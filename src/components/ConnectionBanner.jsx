export default function ConnectionBanner({ estadoConexion }) {
  if (estadoConexion === 'conectado') return null

  const mensaje =
    estadoConexion === 'conectando'
      ? 'Conectando con el servidor…'
      : 'Sin conexión. Los cambios no se están guardando ni actualizando en vivo.'

  return (
    <div className="bg-fiesta-rojo text-white text-sm font-medium text-center py-2 px-3 sticky top-0 z-50 border-b border-white/15 flex items-center justify-center gap-2">
      <span className={estadoConexion === 'conectando' ? 'animate-pulse' : ''}>●</span>
      {mensaje}
    </div>
  )
}
