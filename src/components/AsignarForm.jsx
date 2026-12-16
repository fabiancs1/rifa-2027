import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { numeroPuesto, formatoMoneda } from '../lib/format'

const MEDIOS_PAGO = [
  { valor: 'nequi', etiqueta: 'Nequi' },
  { valor: 'daviplata', etiqueta: 'Daviplata' },
  { valor: 'bancolombia', etiqueta: 'Bancolombia' },
  { valor: 'efectivo', etiqueta: 'Efectivo' },
  { valor: 'otro', etiqueta: 'Otro' },
]

export default function AsignarForm({ numeros, config, alCerrar, alTerminar }) {
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')
  const [medioPago, setMedioPago] = useState('nequi')
  const [nota, setNota] = useState('')
  const [estado, setEstado] = useState('apartado')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  async function describirConflicto(mensaje) {
    const coincidencia = mensaje.match(/puesto_ocupado:\s*(\d+)/)
    if (!coincidencia) return mensaje
    const numero = Number(coincidencia[1])
    const { data } = await supabase
      .from('puestos')
      .select('estado, compras(comprador_nombre)')
      .eq('numero', numero)
      .maybeSingle()
    const nombreComprador = data?.compras?.comprador_nombre
    return nombreComprador
      ? `El puesto ${numeroPuesto(numero)} ya quedó ${data.estado} a nombre de "${nombreComprador}". Actualiza la pantalla y elige otro.`
      : `El puesto ${numeroPuesto(numero)} ya no está libre. Actualiza la pantalla y elige otro.`
  }

  async function manejarEnvio(e) {
    e.preventDefault()
    if (!nombre.trim()) {
      setError('Escribe el nombre del comprador.')
      return
    }
    setEnviando(true)
    setError('')

    const { error: errorRpc } = await supabase.rpc('asignar_puestos', {
      p_numeros: numeros,
      p_nombre: nombre.trim(),
      p_telefono: telefono.trim() || null,
      p_medio_pago: medioPago,
      p_nota: nota.trim() || null,
      p_estado: estado,
    })

    if (errorRpc) {
      const mensaje = errorRpc.message || ''
      if (mensaje.includes('puesto_ocupado')) setError(await describirConflicto(mensaje))
      else if (mensaje.includes('ventas_cerradas')) setError('Las ventas ya están cerradas.')
      else setError('No se pudo guardar. Revisa tu conexión e intenta de nuevo.')
      setEnviando(false)
      return
    }

    setEnviando(false)
    alTerminar()
  }

  const total = numeros.length * (config.precio_puesto ?? 0)

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center" onClick={alCerrar}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={manejarEnvio}
        className="glass-strong w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl p-6 max-h-[90vh] overflow-y-auto"
      >
        <h2 className="font-display text-xl font-bold text-fiesta-dorado mb-1">
          Asignar puesto{numeros.length > 1 ? 's' : ''}
        </h2>
        <p className="text-sm text-white/70 mb-5">
          {numeros.map(numeroPuesto).join(', ')} — {formatoMoneda(total)}
        </p>

        <label className="block text-sm mb-1.5 text-white/80">Nombre del comprador *</label>
        <input
          autoFocus
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="glass-input w-full mb-3.5 rounded-xl px-3.5 py-3 outline-none transition-colors"
          placeholder="Nombre completo"
        />

        <label className="block text-sm mb-1.5 text-white/80">Teléfono</label>
        <input
          type="tel"
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
          className="glass-input w-full mb-3.5 rounded-xl px-3.5 py-3 outline-none transition-colors"
          placeholder="3xxxxxxxxx"
        />

        <label className="block text-sm mb-1.5 text-white/80">Medio de pago</label>
        <select
          value={medioPago}
          onChange={(e) => setMedioPago(e.target.value)}
          className="glass-input w-full mb-3.5 rounded-xl px-3.5 py-3 outline-none transition-colors"
        >
          {MEDIOS_PAGO.map((m) => (
            <option key={m.valor} value={m.valor} className="bg-fiesta-fondo">
              {m.etiqueta}
            </option>
          ))}
        </select>

        <label className="block text-sm mb-1.5 text-white/80">Nota (opcional)</label>
        <input
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          className="glass-input w-full mb-3.5 rounded-xl px-3.5 py-3 outline-none transition-colors"
          placeholder="Ej. paga el viernes"
        />

        <div className="flex gap-2 mb-5">
          <button
            type="button"
            onClick={() => setEstado('apartado')}
            className={`flex-1 rounded-xl py-2.5 text-sm font-medium transition-colors ${
              estado === 'apartado' ? 'bg-fiesta-apartado text-fiesta-fondo' : 'bg-white/10 hover:bg-white/15'
            }`}
          >
            Apartado
          </button>
          <button
            type="button"
            onClick={() => setEstado('pagado')}
            className={`flex-1 rounded-xl py-2.5 text-sm font-medium transition-colors ${
              estado === 'pagado' ? 'bg-fiesta-libre text-fiesta-fondo' : 'bg-white/10 hover:bg-white/15'
            }`}
          >
            Ya pagó
          </button>
        </div>

        {error && <p className="text-fiesta-rojo text-sm mb-4">{error}</p>}

        <div className="flex gap-2">
          <button type="button" onClick={alCerrar} className="flex-1 rounded-xl py-3 bg-white/10 hover:bg-white/15 transition-colors">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={enviando}
            className="btn-gold flex-1 rounded-xl py-3 font-display font-semibold disabled:opacity-60"
          >
            {enviando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  )
}
