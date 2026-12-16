import { NavLink, Outlet } from 'react-router-dom'
import { useAuth, nombreCorto } from '../lib/AuthContext'
import ConnectionBanner from './ConnectionBanner'

const ITEMS_NAV = [
  { to: '/', etiqueta: 'Tablero', icono: '🎟️' },
  { to: '/panel', etiqueta: 'Panel', icono: '📊' },
  { to: '/cartilla', etiqueta: 'Cartilla', icono: '🖼️' },
  { to: '/sorteo', etiqueta: 'Sorteo', icono: '🎲' },
  { to: '/config', etiqueta: 'Ajustes', icono: '⚙️' },
]

export default function Layout({ estadoConexion }) {
  const { usuario, cerrarSesion } = useAuth()

  return (
    <div className="min-h-screen flex flex-col bg-fiesta-fondo text-white">
      <ConnectionBanner estadoConexion={estadoConexion} />

      <header className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 sticky top-0 bg-fiesta-fondo/95 backdrop-blur z-40">
        <span className="font-bold text-fiesta-dorado text-sm sm:text-base">🎉 Arranca el 2027</span>
        <div className="flex items-center gap-2 text-sm text-white/70">
          <span className="hidden sm:inline">{nombreCorto(usuario)}</span>
          <button onClick={cerrarSesion} className="text-xs bg-white/10 px-2.5 py-1 rounded-full hover:bg-white/20">
            Salir
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-fiesta-fondo2/95 backdrop-blur border-t border-white/10 flex z-40">
        {ITEMS_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-0.5 py-2 text-[11px] ${
                isActive ? 'text-fiesta-dorado' : 'text-white/60'
              }`
            }
          >
            <span className="text-lg">{item.icono}</span>
            {item.etiqueta}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
