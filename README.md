# 🎉 Arranca el 2027 con toda — Rifa 2027

App web para administrar la rifa entre **Fabián** y **Lore**: 100 puestos, tablero en vivo, comprobantes, cartilla para compartir y sorteo. Pensada para usarse sobre todo desde el celular.

**Tecnología:** React + Vite + Tailwind CSS · Supabase (base de datos, login, Realtime, Storage) · GitHub Pages.

## ✅ Estado actual

Ya está todo creado y publicado:

- **App en vivo:** https://fabiancs1.github.io/rifa-2027/
- **Proyecto Supabase:** `rifa-2027` (ref `oxvfgagwhirgajawllxl`), con el esquema de [`schema.sql`](./supabase/schema.sql) ya corrido.
- **Registro público desactivado** y cuenta de **Fabián** ya creada (`fabiandropi326@gmail.com`).
- **Repo de GitHub público** con el workflow de Actions ya publicando en cada push a `main`, y los secretos `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` ya configurados.

Pendiente: crear la cuenta de **Lore** (pasos en la sección 4 de abajo) y las pruebas reales del checklist más adelante en este documento.

---

## 1. Crear el proyecto en Supabase

1. Entra a [supabase.com](https://supabase.com), crea una cuenta (o inicia sesión) y pulsa **New project**.
2. Elige un nombre (ej. `rifa-2027`), una contraseña de base de datos (guárdala en un lugar seguro) y la región más cercana (`South America` si está disponible).
3. Espera a que el proyecto termine de crearse (1-2 minutos).

## 2. Correr el esquema SQL

1. En el panel de Supabase, ve a **SQL Editor** → **New query**.
2. Abre el archivo [`supabase/schema.sql`](./supabase/schema.sql) de este repositorio, copia **todo** su contenido y pégalo en el editor.
3. Pulsa **Run**. Debe terminar sin errores y dejar creadas las tablas, las políticas de seguridad, las funciones, el bucket de Storage y las tablas en Realtime.

## 3. Desactivar el registro público

1. Ve a **Authentication → Sign In / Providers**.
2. En la sección "User Signups", apaga **"Allow new users to sign up"** y pulsa **Save changes** (el toggle solo no guarda nada).

Esto es importante: las políticas de seguridad (RLS) de este proyecto dan acceso a **cualquier cuenta autenticada**. Como solo tú vas a crear las 2 cuentas a mano y nadie más puede registrarse, "autenticado" equivale en la práctica a "Fabián o Lore".

## 4. Crear las 2 cuentas (Fabián y Lore)

1. Ve a **Authentication → Users → Add user → Create new user**.
2. Crea una cuenta para Fabián (correo + contraseña) y otra para Lore. Marca "Auto Confirm User" en ambas para que no necesiten verificar el correo.
3. Copia el **UID** de cada usuario (aparece en la tabla de usuarios).
4. Vuelve al **SQL Editor** y corre (reemplazando los UID y nombres reales):

```sql
insert into vendedores (id, nombre) values
  ('uuid-de-fabian', 'Fabián'),
  ('uuid-de-lore',   'Lore');
```

Esto es lo que hace que la app muestre "Fabián" / "Lore" en vez de códigos largos (no se puede leer la lista de usuarios desde el navegador por seguridad).

## 5. Copiar las credenciales a tu `.env`

1. En Supabase, ve a **Project Settings → API Keys**.
2. Copia la **Project URL** (sección General) y la **Publishable key** (empieza con `sb_publishable_...`; ⚠️ nunca uses una **Secret key**, esas son privadas).
3. En este proyecto, copia `.env.example` como `.env`:

```bash
cp .env.example .env
```

4. Pega los valores:

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

## 6. Probar en tu computador

```bash
npm install
npm run dev
```

Abre la URL que aparece en la terminal (algo como `http://localhost:5173/rifa-2027/`). Deberías ver la pantalla de ingreso; entra con el correo y contraseña de alguna de las 2 cuentas.

## 7. Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub y súbele este código:

```bash
git remote add origin https://github.com/TU-USUARIO/rifa-2027.git
git branch -M main
git push -u origin main
```

2. Si tu repositorio **no** se llama `rifa-2027`, abre `vite.config.js` y cambia la constante `BASE` para que coincida (ej. `/nombre-de-tu-repo/`).
3. ⚠️ GitHub Pages gratis **no publica desde un repositorio privado** (pide plan pago o hacerlo público). Si quieres mantenerlo privado, usa Vercel o Netlify en su lugar. Si lo haces público: el código fuente queda visible, pero nunca contiene comprobantes, datos de compradores, contraseñas ni la `service_role key` (todo eso lo bloquea `.gitignore` y nunca se escribe en el código).
4. En GitHub, ve a **Settings → Pages** y en "Build and deployment" elige **GitHub Actions** como fuente (no "Deploy from a branch").
5. Ve a **Settings → Secrets and variables → Actions → New repository secret** y crea dos secretos:
   - `VITE_SUPABASE_URL` → tu Project URL de Supabase.
   - `VITE_SUPABASE_ANON_KEY` → tu Publishable key.
6. Cada `git push` a `main` dispara el workflow [`deploy.yml`](./.github/workflows/deploy.yml), que compila la app y la publica. Puedes ver el progreso en la pestaña **Actions** del repo.
7. Cuando termine, la app queda en `https://TU-USUARIO.github.io/rifa-2027/`.

La app usa `HashRouter` (las URLs llevan un `#`) específicamente para que **recargar la página o entrar directo a una pestaña nunca dé error 404** en GitHub Pages.

---

## Qué sí probé y qué no

Ya hay un proyecto Supabase real corriendo (ver "Estado actual" arriba) y probé esto directamente contra él:

- ✅ La app compila sin errores (`npm run build`).
- ✅ Las 5 pantallas (Tablero, Panel, Cartilla, Sorteo, Configuración) cargan y se ven bien en móvil, con la paleta festiva.
- ✅ El banner de "sin conexión" aparece correctamente cuando Supabase no responde, y la app no se queda trabada en "Cargando…" (encontré y corregí un error real: las consultas de supabase-js a veces se quedan colgadas si falla la red, sin resolver ni rechazar nunca; ahora hay un límite de tiempo de 12 segundos).
- ✅ La generación de la imagen de la cartilla (html-to-image) funciona de principio a fin y se ve bien.
- ✅ El SQL completo (`schema.sql`) corrió sin errores contra el proyecto real: las 7 tablas, las funciones, los triggers, el bucket de Storage y las políticas RLS quedaron creados. Confirmado en el Table Editor: los 100 puestos sembrados, 1 política RLS activa.
- ✅ El registro público quedó desactivado (guardado y verificado recargando la página).
- ✅ Se creó la cuenta de Fabián (`fabiandropi326@gmail.com`) vía el dashboard y su fila en `vendedores`.
- ✅ El repo está publicado en GitHub (`fabiancs1/rifa-2027`, público porque Pages gratis no soporta repos privados) y el workflow de Actions compiló y desplegó sin errores en `https://fabiancs1.github.io/rifa-2027/`.

**Lo que todavía falta probar** (requiere que tú uses la app con tu cuenta, o que creemos la cuenta de Lore):

- Inicio de sesión real con las 2 cuentas (la de Lore aún no se creó — dime cuándo quieres hacerlo).
- Que la función `asignar_puestos` realmente impida que dos vendedores tomen el mismo puesto a la vez (el diseño usa `SELECT ... FOR UPDATE`, que es la forma correcta de lograrlo en Postgres, pero no se probó con dos sesiones simultáneas reales).
- Subida de comprobantes al bucket de Storage y las URLs firmadas.
- Sincronización en tiempo real entre dos dispositivos/cuentas.
- Acceso sin iniciar sesión (debería no ver nada, por las políticas RLS).

### Checklist para terminar de probar

1. **Login real:** entra a https://fabiancs1.github.io/rifa-2027/ con la cuenta de Fabián.
2. **Dos usuarios, mismo puesto:** cuando exista la cuenta de Lore, desde dos celulares/navegadores distintos intenten apartar el mismo número casi al mismo tiempo. Solo uno debe lograrlo; el otro debe ver el aviso de quién lo tomó.
3. **Comprobantes:** suban una captura de pedido y una de pago a un puesto, desde galería y desde cámara.
4. **Tiempo real:** con dos pestañas/dispositivos logueados con las 2 cuentas, hagan un cambio en una y confirmen que aparece en la otra sin recargar.
5. **Acceso sin login:** abran la URL en una ventana de incógnito sin iniciar sesión; no debe poder leer ni escribir nada (deben quedar solo en la pantalla de ingreso).
6. **Cartilla:** exporten la cartilla en los 2 tamaños y revisen que se vea bien y que los datos (libres, fecha de actualización) sean correctos.

---

## Estructura del proyecto

```
src/
  lib/            # Supabase, autenticación, formato, captura de imágenes
  components/     # Tablero, modal de puesto, formularios, comprobantes
  pages/          # Panel, Cartilla, Sorteo, Configuración
supabase/
  schema.sql      # Todo el SQL: tablas, RLS, funciones, Storage, Realtime
.github/workflows/
  deploy.yml      # Publica en GitHub Pages en cada push a main
```

## Notas y límites conocidos

- Las fechas (cierre de ventas, sorteo) se guardan como si el reloj del celular estuviera en hora de Colombia. Si alguien edita la configuración desde un celular con otra zona horaria, la hora guardada podría no ser la esperada — en la práctica, como la app es para uso local en Colombia, no debería pasar.
- Al liberar un puesto, se borra la fila de "compra" asociada (y sus comprobantes), pero los **archivos ya subidos a Storage no se eliminan automáticamente** para evitar borrados accidentales. De vez en cuando puedes limpiar el bucket `comprobantes` a mano desde el panel de Supabase si quieres liberar espacio.
- El export a Excel en realidad genera un **CSV con codificación UTF-8**, que Excel abre perfectamente (se evitó la librería `xlsx` porque tiene una vulnerabilidad de seguridad conocida sin parche).
