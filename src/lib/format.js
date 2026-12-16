const ZONA = 'America/Bogota'

export function formatoMoneda(valor) {
  if (valor === null || valor === undefined) return '$0'
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor)
}

export function formatoFecha(iso, opciones = {}) {
  if (!iso) return ''
  const fecha = new Date(iso)
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: ZONA,
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    ...opciones,
  }).format(fecha)
}

export function formatoFechaCorta(iso) {
  if (!iso) return ''
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: ZONA,
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso))
}

export function numeroPuesto(n) {
  return String(n).padStart(2, '0')
}

export function horasDesde(iso) {
  if (!iso) return Infinity
  return (Date.now() - new Date(iso).getTime()) / 3_600_000
}

export function soloDigitos(texto) {
  return (texto || '').replace(/\D/g, '')
}

// Construye un enlace wa.me a partir de un teléfono colombiano (con o sin indicativo)
export function enlaceWhatsapp(telefono, mensaje) {
  let digitos = soloDigitos(telefono)
  if (digitos.length === 10) digitos = '57' + digitos
  return `https://wa.me/${digitos}?text=${encodeURIComponent(mensaje)}`
}
