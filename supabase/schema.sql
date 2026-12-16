-- ============================================================================
-- Rifa 2027 — esquema completo de Supabase
-- Correr una sola vez en: Supabase Dashboard -> SQL Editor -> New query -> Run
--
-- Requisito previo de seguridad (hazlo en Authentication -> Providers -> Email):
-- desactivar "Allow new users to sign up". Las políticas de abajo asumen que
-- el ÚNICO modo de tener una cuenta autenticada es que tú crees las 2 cuentas
-- a mano desde Authentication -> Users -> Add user.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABLAS
-- ----------------------------------------------------------------------------

create table if not exists config (
  id smallint primary key default 1 check (id = 1),
  titulo text not null default 'Arranca el 2027 con toda',
  premio_texto text not null default 'Premio por valor de $1.000.000',
  precio_puesto integer not null default 20000,
  total_puestos smallint not null default 100,
  loteria text not null default 'Lotería de Boyacá',
  regla_sorteo text not null default 'Gana el puesto cuyo número coincida con las dos últimas cifras del premio mayor. Si ese puesto no está pagado, no hay ganador y se aplica la regla configurada por los vendedores.',
  fecha_sorteo timestamptz not null default '2027-01-09 20:00:00-05',
  fecha_cierre_ventas timestamptz not null default '2027-01-08 18:00:00-05',
  numero_autorizacion text,
  costo_premio integer not null default 1000000,
  costo_permiso integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists compras (
  id uuid primary key default gen_random_uuid(),
  comprador_nombre text not null,
  comprador_telefono text,
  medio_pago text check (medio_pago in ('nequi', 'daviplata', 'bancolombia', 'efectivo', 'otro')),
  nota text,
  vendedor_id uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists puestos (
  numero smallint primary key check (numero between 0 and 99),
  estado text not null default 'libre' check (estado in ('libre', 'apartado', 'pagado')),
  compra_id uuid references compras(id) on delete set null,
  fecha_apartado timestamptz,
  fecha_pagado timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists comprobantes (
  id uuid primary key default gen_random_uuid(),
  compra_id uuid not null references compras(id) on delete cascade,
  tipo text not null check (tipo in ('pedido', 'pago')),
  storage_path text not null,
  subido_por uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists historial (
  id bigint generated always as identity primary key,
  puesto_numero smallint,
  accion text not null,
  detalle jsonb,
  usuario_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Nombre para mostrar de cada vendedor. auth.users no se puede consultar
-- desde el cliente, así que aquí guardamos un mapeo id -> "Fabián" / "Lore".
-- Se llena a mano después de crear las 2 cuentas (ver README).
create table if not exists vendedores (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null
);

create table if not exists sorteo (
  id smallint primary key default 1 check (id = 1),
  numero_loteria text,
  dos_cifras smallint,
  puesto_ganador smallint,
  responsable_id uuid references auth.users(id),
  created_at timestamptz
);

-- Fila única de configuración y de sorteo
insert into config (id) values (1) on conflict (id) do nothing;

-- Sembrar los 100 puestos (00 a 99)
insert into puestos (numero)
select n from generate_series(0, 99) as n
on conflict (numero) do nothing;

-- ----------------------------------------------------------------------------
-- 2. HISTORIAL AUTOMÁTICO (triggers)
-- ----------------------------------------------------------------------------

create or replace function _registrar_historial_puesto() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and (new.estado is distinct from old.estado or new.compra_id is distinct from old.compra_id) then
    insert into historial (puesto_numero, accion, detalle, usuario_id)
    values (
      new.numero,
      'cambio_estado',
      jsonb_build_object('de', old.estado, 'a', new.estado, 'compra_id', new.compra_id),
      auth.uid()
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_historial_puesto on puestos;
create trigger trg_historial_puesto
  after update on puestos
  for each row execute function _registrar_historial_puesto();

create or replace function _registrar_historial_compra() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    insert into historial (puesto_numero, accion, detalle, usuario_id)
    values (null, 'edicion_compra', jsonb_build_object('compra_id', new.id, 'nombre', new.comprador_nombre), auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists trg_historial_compra on compras;
create trigger trg_historial_compra
  after update on compras
  for each row execute function _registrar_historial_compra();

-- Limpieza de compras huérfanas: si un puesto deja de apuntar a una compra
-- y ya ningún otro puesto la referencia, se borra la compra (y en cascada
-- sus filas de "comprobantes"; los archivos del Storage quedan huérfanos,
-- bórralos manualmente de vez en cuando desde el bucket si quieres liberar espacio).
create or replace function _limpiar_compra_huerfana() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_viejo uuid;
begin
  v_viejo := old.compra_id;
  if v_viejo is not null and v_viejo is distinct from new.compra_id then
    if not exists (select 1 from puestos where compra_id = v_viejo) then
      delete from compras where id = v_viejo;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_limpiar_compra_huerfana on puestos;
create trigger trg_limpiar_compra_huerfana
  after update on puestos
  for each row execute function _limpiar_compra_huerfana();

-- ----------------------------------------------------------------------------
-- 3. FUNCIÓN ATÓMICA DE ASIGNACIÓN (evita doble venta del mismo puesto)
-- ----------------------------------------------------------------------------

create or replace function asignar_puestos(
  p_numeros smallint[],
  p_nombre text,
  p_telefono text,
  p_medio_pago text,
  p_nota text,
  p_estado text default 'apartado'
) returns uuid
language plpgsql
security definer set search_path = public as $$
declare
  v_compra_id uuid;
  v_fila record;
begin
  if auth.uid() is null then
    raise exception 'no_autenticado';
  end if;
  if p_estado not in ('apartado', 'pagado') then
    raise exception 'estado_invalido: %', p_estado;
  end if;
  if (select fecha_cierre_ventas from config where id = 1) < now() then
    raise exception 'ventas_cerradas';
  end if;

  -- Bloquea las filas involucradas para serializar asignaciones concurrentes.
  perform 1 from puestos where numero = any(p_numeros) for update;

  select numero, estado into v_fila
  from puestos
  where numero = any(p_numeros) and estado <> 'libre'
  limit 1;

  if found then
    raise exception 'puesto_ocupado: % ya está %', v_fila.numero, v_fila.estado;
  end if;

  insert into compras (comprador_nombre, comprador_telefono, medio_pago, nota, vendedor_id)
  values (p_nombre, p_telefono, p_medio_pago, p_nota, auth.uid())
  returning id into v_compra_id;

  update puestos
  set estado = p_estado,
      compra_id = v_compra_id,
      fecha_apartado = case when p_estado = 'apartado' then now() else fecha_apartado end,
      fecha_pagado = case when p_estado = 'pagado' then now() else fecha_pagado end,
      updated_at = now()
  where numero = any(p_numeros);

  return v_compra_id;
end;
$$;

-- Mueve un puesto ocupado hacia otro número libre, conservando la misma compra.
create or replace function mover_puesto(p_origen smallint, p_destino smallint) returns void
language plpgsql
security definer set search_path = public as $$
declare
  v_origen record;
  v_destino record;
begin
  if auth.uid() is null then
    raise exception 'no_autenticado';
  end if;

  perform 1 from puestos where numero in (p_origen, p_destino) for update;

  select * into v_origen from puestos where numero = p_origen;
  select * into v_destino from puestos where numero = p_destino;

  if v_origen.estado = 'libre' then
    raise exception 'origen_libre';
  end if;
  if v_destino.estado <> 'libre' then
    raise exception 'destino_ocupado: % ya está %', p_destino, v_destino.estado;
  end if;

  update puestos
  set estado = v_origen.estado,
      compra_id = v_origen.compra_id,
      fecha_apartado = v_origen.fecha_apartado,
      fecha_pagado = v_origen.fecha_pagado,
      updated_at = now()
  where numero = p_destino;

  update puestos
  set estado = 'libre', compra_id = null, fecha_apartado = null, fecha_pagado = null, updated_at = now()
  where numero = p_origen;
end;
$$;

-- Libera un puesto (con confirmación ya resuelta en el cliente).
create or replace function liberar_puesto(p_numero smallint) returns void
language plpgsql
security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'no_autenticado';
  end if;
  update puestos
  set estado = 'libre', compra_id = null, fecha_apartado = null, fecha_pagado = null, updated_at = now()
  where numero = p_numero;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. RLS — solo usuarios autenticados (las 2 cuentas; el alta pública está
--    desactivada en Auth, así que "autenticado" equivale a "Fabián o Lore").
-- ----------------------------------------------------------------------------

alter table config enable row level security;
alter table compras enable row level security;
alter table puestos enable row level security;
alter table comprobantes enable row level security;
alter table historial enable row level security;
alter table sorteo enable row level security;
alter table vendedores enable row level security;

drop policy if exists "autenticados_todo" on config;
create policy "autenticados_todo" on config for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "autenticados_todo" on compras;
create policy "autenticados_todo" on compras for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "autenticados_todo" on puestos;
create policy "autenticados_todo" on puestos for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "autenticados_todo" on comprobantes;
create policy "autenticados_todo" on comprobantes for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "autenticados_lee" on historial;
create policy "autenticados_lee" on historial for select
  using (auth.role() = 'authenticated');

drop policy if exists "autenticados_escribe" on historial;
create policy "autenticados_escribe" on historial for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "autenticados_todo" on sorteo;
create policy "autenticados_todo" on sorteo for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "autenticados_todo" on vendedores;
create policy "autenticados_todo" on vendedores for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- 5. STORAGE — bucket privado de comprobantes
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('comprobantes', 'comprobantes', false, 8388608) -- 8 MB por archivo
on conflict (id) do nothing;

drop policy if exists "comprobantes_autenticados" on storage.objects;
create policy "comprobantes_autenticados" on storage.objects for all
  using (bucket_id = 'comprobantes' and auth.role() = 'authenticated')
  with check (bucket_id = 'comprobantes' and auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- 6. REALTIME — para que los cambios de un vendedor le aparezcan al otro sin recargar
-- ----------------------------------------------------------------------------

-- (en un DO block con comprobación, para que el script se pueda volver a
-- correr sin error si una tabla ya estaba agregada a la publicación)
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'puestos') then
    alter publication supabase_realtime add table puestos;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'compras') then
    alter publication supabase_realtime add table compras;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'comprobantes') then
    alter publication supabase_realtime add table comprobantes;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sorteo') then
    alter publication supabase_realtime add table sorteo;
  end if;
end $$;

alter table puestos replica identity full;
alter table compras replica identity full;
alter table comprobantes replica identity full;

-- ============================================================================
-- Fin del esquema. Siguientes pasos:
-- 1. Authentication -> Providers -> Email -> desactivar "Allow new users to sign up".
-- 2. Authentication -> Users -> Add user: crea las 2 cuentas (email + password).
-- 3. Copia el UUID de cada usuario (columna "UID" en esa misma pantalla) y
--    corre esto, reemplazando los UUID y nombres reales:
--
--    insert into vendedores (id, nombre) values
--      ('uuid-de-fabian', 'Fabián'),
--      ('uuid-de-lore',   'Lore');
--
-- 4. Copia Project URL + anon public key (Project Settings -> API) a tu .env.
-- ============================================================================
