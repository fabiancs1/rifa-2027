import { toPng } from 'html-to-image'

export async function capturarPng(nodo, ancho, alto) {
  // Dos pasadas: la fuente/el layout a veces tarda un tick en estar listo en el DOM offscreen.
  await toPng(nodo, { width: ancho, height: alto, pixelRatio: 1 })
  return toPng(nodo, { width: ancho, height: alto, pixelRatio: 1 })
}

export async function compartirOdescargar(dataUrl, nombreArchivo, titulo) {
  try {
    const respuesta = await fetch(dataUrl)
    const blob = await respuesta.blob()
    const archivo = new File([blob], nombreArchivo, { type: 'image/png' })
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      await navigator.share({ files: [archivo], title: titulo })
      return 'compartido'
    }
  } catch {
    // sigue a la descarga
  }
  const enlace = document.createElement('a')
  enlace.href = dataUrl
  enlace.download = nombreArchivo
  enlace.click()
  return 'descargado'
}
