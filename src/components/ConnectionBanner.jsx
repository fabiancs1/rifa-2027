export default function ConnectionBanner({ estadoConexion }) {
  if (estadoConexion === 'conectado') return null

  const mensaje =
    estadoConexion === 'conectando'
      ? 'Conectando con el servidor…'
      : 'Sin conexión. Los cambios no se están guardando ni actualizando en vivo.'

  return (
    <div className="bg-fiesta-rojo/90 text-white text-sm font-medium text-center py-1.5 px-3 sticky top-0 z-50">
      {mensaje}
    </div>
  )
}
