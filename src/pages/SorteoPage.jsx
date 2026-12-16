import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { numeroPuesto } from '../lib/format'
import { capturarPng, compartirOdescargar } from '../lib/capturarImagen'
import ResultadoSorteoLienzo from '../components/ResultadoSorteoLienzo'

export default function SorteoPage({ config, puestos, sorteo, vendedores }) {
  const { usuario } = useAuth()
  const [numeroLoteria, setNumeroLoteria] = useState(sorteo?.numero_loteria ?? '')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [generando, setGenerando] = useState(false)
  const nodoRef = useRef(null)

  const puestoGanador = sorteo?.puesto_ganador != null ? puestos.find((p) => p.numero === sorteo.puesto_ganador) : null
  const nombreResponsable = sorteo?.responsable_id ? vendedores[sorteo.responsable_id] : null

  async function registrarSorteo(e) {
    e.preventDefault()
    const soloDigitos = numeroLoteria.replace(/\D/g, '')
    if (soloDigitos.length < 2) {
      setError('Escribe el número completo del premio mayor.')
      return
    }
    const dosCifras = Number(soloDigitos.slice(-2))
    setGuardando(true)
    setError('')
    const { error: errorUpsert } = await supabase.from('sorteo').upsert({
      id: 1,
      numero_loteria: numeroLoteria.trim(),
      dos_cifras: dosCifras,
      puesto_ganador: dosCifras,
      responsable_id: usuario.id,
      created_at: new Date().toISOString(),
    })
    setGuardando(false)
    if (errorUpsert) setError('No se pudo guardar el resultado.')
  }

  async function generarImagen() {
    setGenerando(true)
    try {
      const dataUrl = await capturarPng(nodoRef.current, 1080, 1350)
      setPreviewUrl(dataUrl)
    } finally {
      setGenerando(false)
    }
  }

  return (
    <div className="p-4 max-w-lg space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-fiesta-dorado mb-1">Sorteo</h1>
        <p className="text-sm text-white/60">{config.regla_sorteo}</p>
      </div>

      <form onSubmit={registrarSorteo} className="glass rounded-2xl p-4">
        <label className="block text-sm mb-1.5 text-white/80">Número completo de la lotería (premio mayor)</label>
        <input
          value={numeroLoteria}
          onChange={(e) => setNumeroLoteria(e.target.value)}
          placeholder="Ej. 4521"
          className="glass-input w-full rounded-xl px-3.5 py-3 mb-3 outline-none transition-colors"
        />
        {error && <p className="text-fiesta-rojo text-sm mb-2">{error}</p>}
        <button disabled={guardando} className="btn-gold w-full rounded-xl py-3 font-display font-semibold text-sm">
          {guardando ? 'Guardando…' : 'Registrar resultado'}
        </button>
      </form>

      {sorteo?.dos_cifras != null && (
        <div className="glass rounded-2xl p-5 text-center">
          <p className="text-sm text-white/60">Las dos últimas cifras fueron</p>
          <p className="font-display text-6xl font-extrabold text-fiesta-dorado drop-shadow-[0_0_24px_rgba(255,200,87,0.4)]">
            {numeroPuesto(sorteo.dos_cifras)}
          </p>
          {puestoGanador?.estado === 'pagado' ? (
            <p className="text-fiesta-libre font-bold mt-2">Ganó {puestoGanador.compra?.comprador_nombre} 🎉</p>
          ) : (
            <p className="text-fiesta-rojo text-sm mt-2">Ese puesto no estaba pagado, no hay ganador.</p>
          )}
          <p className="text-xs text-white/40 mt-2">Responsable: {nombreResponsable || '—'}</p>

          <button onClick={generarImagen} disabled={generando} className="w-full mt-4 rounded-xl py-2.5 bg-white/10 hover:bg-white/15 text-sm transition-colors">
            {generando ? 'Generando…' : 'Generar imagen del resultado'}
          </button>
        </div>
      )}

      {previewUrl && (
        <div className="glass rounded-2xl overflow-hidden">
          <img src={previewUrl} alt="Resultado del sorteo" className="w-full" />
        </div>
      )}
      {previewUrl && (
        <button
          onClick={() => compartirOdescargar(previewUrl, 'resultado-sorteo.png', config.titulo)}
          className="btn-gold w-full rounded-xl py-3 font-display font-semibold text-sm"
        >
          Descargar / Compartir
        </button>
      )}

      <div style={{ position: 'fixed', top: 0, left: -99999, pointerEvents: 'none' }}>
        <ResultadoSorteoLienzo
          ref={nodoRef}
          config={config}
          sorteo={sorteo}
          puestoGanador={puestoGanador}
          nombreResponsable={nombreResponsable}
        />
      </div>
    </div>
  )
}
