import { useEffect, useRef, useState } from 'react'
import imageCompression from 'browser-image-compression'
import { supabase } from '../lib/supabase'

export default function ComprobanteUploader({ compraId, tipo, etiqueta, comprobantes, usuarioId }) {
  const inputRef = useRef(null)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState('')
  const [urlsFirmadas, setUrlsFirmadas] = useState({})
  const [verGrande, setVerGrande] = useState(null)

  const propios = comprobantes.filter((c) => c.tipo === tipo)

  useEffect(() => {
    let cancelado = false
    async function cargarUrls() {
      const entradas = await Promise.all(
        propios.map(async (c) => {
          const { data } = await supabase.storage.from('comprobantes').createSignedUrl(c.storage_path, 600)
          return [c.id, data?.signedUrl]
        })
      )
      if (!cancelado) setUrlsFirmadas(Object.fromEntries(entradas))
    }
    if (propios.length) cargarUrls()
    return () => {
      cancelado = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propios.map((c) => c.id).join(',')])

  async function subirArchivo(archivo, reemplazandoId) {
    setError('')
    setSubiendo(true)
    try {
      const comprimido = await imageCompression(archivo, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1600,
        useWebWorker: true,
      })
      const extension = (archivo.name.split('.').pop() || 'jpg').toLowerCase()
      const ruta = `${compraId}/${tipo}-${Date.now()}.${extension}`

      const { error: errorSubida } = await supabase.storage
        .from('comprobantes')
        .upload(ruta, comprimido, { contentType: archivo.type || 'image/jpeg' })
      if (errorSubida) throw errorSubida

      const { error: errorInsert } = await supabase
        .from('comprobantes')
        .insert({ compra_id: compraId, tipo, storage_path: ruta, subido_por: usuarioId })
      if (errorInsert) throw errorInsert

      if (reemplazandoId) {
        const anterior = comprobantes.find((c) => c.id === reemplazandoId)
        if (anterior) {
          await supabase.storage.from('comprobantes').remove([anterior.storage_path])
          await supabase.from('comprobantes').delete().eq('id', anterior.id)
        }
      }
    } catch (e) {
      setError('No se pudo subir el comprobante. Intenta de nuevo.')
      console.error(e)
    } finally {
      setSubiendo(false)
    }
  }

  async function eliminar(comprobante) {
    await supabase.storage.from('comprobantes').remove([comprobante.storage_path])
    await supabase.from('comprobantes').delete().eq('id', comprobante.id)
  }

  function elegirArchivo(reemplazandoId) {
    inputRef.current.dataset.reemplazando = reemplazandoId || ''
    inputRef.current.click()
  }

  function alSeleccionar(e) {
    const archivo = e.target.files[0]
    const reemplazandoId = inputRef.current.dataset.reemplazando || null
    e.target.value = ''
    if (archivo) subirArchivo(archivo, reemplazandoId)
  }

  return (
    <div className="mb-4">
      <p className="text-sm text-white/80 mb-2">{etiqueta}</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={alSeleccionar}
      />

      <div className="flex gap-2 flex-wrap">
        {propios.map((c) => (
          <div key={c.id} className="glass relative w-20 h-20 rounded-xl overflow-hidden">
            {urlsFirmadas[c.id] ? (
              <img
                src={urlsFirmadas[c.id]}
                alt={etiqueta}
                className="w-full h-full object-cover cursor-pointer"
                onClick={() => setVerGrande(urlsFirmadas[c.id])}
              />
            ) : (
              <div className="w-full h-full animate-pulse bg-white/10" />
            )}
            <div className="absolute bottom-0 inset-x-0 flex text-[10px] bg-black/65 backdrop-blur-sm">
              <button className="flex-1 py-1 hover:bg-white/10 transition-colors" onClick={() => elegirArchivo(c.id)}>
                ↻
              </button>
              <button className="flex-1 py-1 text-fiesta-rojo hover:bg-white/10 transition-colors" onClick={() => eliminar(c)}>
                🗑
              </button>
            </div>
          </div>
        ))}

        <button
          onClick={() => elegirArchivo(null)}
          disabled={subiendo}
          className="glass-input w-20 h-20 rounded-xl border-dashed flex flex-col items-center justify-center text-white/60 text-xs disabled:opacity-50 transition-colors hover:bg-white/10"
        >
          {subiendo ? 'Subiendo…' : <>📷 Subir</>}
        </button>
      </div>

      {error && <p className="text-fiesta-rojo text-xs mt-1.5">{error}</p>}

      {verGrande && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
          onClick={() => setVerGrande(null)}
        >
          <img src={verGrande} alt={etiqueta} className="max-w-full max-h-full rounded-xl" />
        </div>
      )}
    </div>
  )
}
