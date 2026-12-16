import { useState } from 'react'
import { supabase } from '../lib/supabase'

function aInputDatetimeLocal(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function ConfigPage({ config }) {
  const [form, setForm] = useState({
    titulo: config.titulo,
    premio_texto: config.premio_texto,
    precio_puesto: config.precio_puesto,
    loteria: config.loteria,
    regla_sorteo: config.regla_sorteo,
    fecha_sorteo: aInputDatetimeLocal(config.fecha_sorteo),
    fecha_cierre_ventas: aInputDatetimeLocal(config.fecha_cierre_ventas),
    numero_autorizacion: config.numero_autorizacion ?? '',
  })
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')

  function cambiar(campo, valor) {
    setForm((anterior) => ({ ...anterior, [campo]: valor }))
  }

  async function guardar(e) {
    e.preventDefault()
    setGuardando(true)
    setMensaje('')
    const { error } = await supabase
      .from('config')
      .update({
        titulo: form.titulo.trim(),
        premio_texto: form.premio_texto.trim(),
        precio_puesto: Number(form.precio_puesto) || 0,
        loteria: form.loteria.trim(),
        regla_sorteo: form.regla_sorteo.trim(),
        fecha_sorteo: form.fecha_sorteo ? new Date(form.fecha_sorteo).toISOString() : null,
        fecha_cierre_ventas: form.fecha_cierre_ventas ? new Date(form.fecha_cierre_ventas).toISOString() : null,
        numero_autorizacion: form.numero_autorizacion.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)
    setGuardando(false)
    setMensaje(error ? 'No se pudo guardar.' : 'Guardado ✓')
  }

  const campo = (etiqueta, nombre, props = {}) => (
    <div className="mb-3.5">
      <label className="block text-sm mb-1.5 text-white/80">{etiqueta}</label>
      <input
        value={form[nombre]}
        onChange={(e) => cambiar(nombre, e.target.value)}
        className="glass-input w-full rounded-xl px-3.5 py-3 text-sm outline-none transition-colors"
        {...props}
      />
    </div>
  )

  return (
    <form onSubmit={guardar} className="p-4 max-w-lg">
      <h1 className="font-display text-xl font-bold text-fiesta-dorado mb-5">Configuración de la rifa</h1>

      <div className="glass rounded-2xl p-4">
        {campo('Título', 'titulo')}
        {campo('Premio (texto)', 'premio_texto')}
        {campo('Precio por puesto (COP)', 'precio_puesto', { type: 'number' })}
        {campo('Lotería', 'loteria')}

        <div className="mb-3.5">
          <label className="block text-sm mb-1.5 text-white/80">Regla del sorteo</label>
          <textarea
            value={form.regla_sorteo}
            onChange={(e) => cambiar('regla_sorteo', e.target.value)}
            rows={3}
            className="glass-input w-full rounded-xl px-3.5 py-3 text-sm outline-none transition-colors"
          />
        </div>

        {campo('Fecha y hora del sorteo', 'fecha_sorteo', { type: 'datetime-local' })}
        {campo('Cierre de ventas', 'fecha_cierre_ventas', { type: 'datetime-local' })}
        {campo('Número de autorización (opcional)', 'numero_autorizacion')}
      </div>

      {mensaje && <p className="text-sm mt-3.5 text-fiesta-dorado">{mensaje}</p>}

      <button disabled={guardando} className="btn-gold w-full rounded-xl py-3 font-display font-semibold mt-3.5">
        {guardando ? 'Guardando…' : 'Guardar cambios'}
      </button>

      <p className="text-xs text-white/40 mt-4">
        Las fechas se guardan en hora de Colombia (America/Bogota). Los costos de premio y permiso se editan desde el Panel.
      </p>
    </form>
  )
}
