import { useEffect, useRef, useState } from 'react'
import CartillaLienzo from '../components/CartillaLienzo'
import { capturarPng, compartirOdescargar } from '../lib/capturarImagen'
import { numeroPuesto, formatoFecha } from '../lib/format'

const TAMANOS = {
  chat: { ancho: 1080, alto: 1350, etiqueta: 'Chats (1080×1350)' },
  estado: { ancho: 1080, alto: 1920, etiqueta: 'Estado de WhatsApp (1080×1920)' },
}

export default function CartillaPage({ config, puestos }) {
  const [tamanoClave, setTamanoClave] = useState('chat')
  const [mostrarNombres, setMostrarNombres] = useState(false)
  const [generando, setGenerando] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [copiado, setCopiado] = useState(false)
  const nodoRef = useRef(null)
  const tamano = TAMANOS[tamanoClave]

  async function generar() {
    setGenerando(true)
    try {
      const dataUrl = await capturarPng(nodoRef.current, tamano.ancho, tamano.alto)
      setPreviewUrl(dataUrl)
    } catch (e) {
      console.error(e)
    } finally {
      setGenerando(false)
    }
  }

  useEffect(() => {
    generar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tamanoClave, mostrarNombres, puestos.length])

  async function descargarOCompartir() {
    if (!previewUrl) return
    await compartirOdescargar(previewUrl, `cartilla-rifa-${tamanoClave}.png`, config.titulo)
  }

  async function copiarLibres() {
    const libres = puestos.filter((p) => p.estado === 'libre').map((p) => numeroPuesto(p.numero))
    await navigator.clipboard.writeText(libres.join(', '))
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  const actualizadoEn = formatoFecha(new Date().toISOString())

  return (
    <div className="p-4">
      <h1 className="font-display text-xl font-bold text-fiesta-dorado mb-4">Exportar cartilla</h1>

      <div className="glass rounded-2xl p-1.5 flex gap-1.5 mb-4">
        {Object.entries(TAMANOS).map(([clave, t]) => (
          <button
            key={clave}
            onClick={() => setTamanoClave(clave)}
            className={`flex-1 rounded-xl py-2.5 text-xs font-medium transition-colors ${
              tamanoClave === clave ? 'bg-gradient-to-br from-fiesta-dorado to-fiesta-dorado2 text-fiesta-fondo' : 'text-white/70 hover:bg-white/5'
            }`}
          >
            {t.etiqueta}
          </button>
        ))}
      </div>

      <label className="glass flex items-center gap-2.5 mb-4 text-sm rounded-2xl px-4 py-3">
        <input type="checkbox" checked={mostrarNombres} onChange={(e) => setMostrarNombres(e.target.checked)} />
        Mostrar solo el primer nombre del comprador en los puestos ocupados
      </label>

      <div className="glass rounded-2xl overflow-hidden mb-4 flex items-center justify-center min-h-[300px]">
        {previewUrl ? (
          <img src={previewUrl} alt="Vista previa de la cartilla" className="max-w-full max-h-[60vh]" />
        ) : (
          <p className="text-white/40 text-sm py-10">Generando vista previa…</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 mb-2.5">
        <button onClick={generar} disabled={generando} className="rounded-xl py-3 bg-white/10 hover:bg-white/15 text-sm transition-colors">
          {generando ? 'Generando…' : 'Actualizar vista previa'}
        </button>
        <button onClick={descargarOCompartir} disabled={!previewUrl} className="btn-gold rounded-xl py-3 font-display font-semibold text-sm">
          Descargar / Compartir
        </button>
      </div>

      <button onClick={copiarLibres} className="w-full rounded-xl py-3 bg-white/10 hover:bg-white/15 text-sm transition-colors">
        {copiado ? '¡Copiado! ✓' : 'Copiar lista de números libres'}
      </button>

      {/* Nodo real usado para capturar la imagen, fuera de la pantalla visible */}
      <div style={{ position: 'fixed', top: 0, left: -99999, pointerEvents: 'none' }}>
        <CartillaLienzo
          ref={nodoRef}
          ancho={tamano.ancho}
          alto={tamano.alto}
          config={config}
          puestos={puestos}
          mostrarNombres={mostrarNombres}
          actualizadoEn={actualizadoEn}
        />
      </div>
    </div>
  )
}
