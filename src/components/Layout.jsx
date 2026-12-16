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
    <div className="min-h-screen flex flex-col text-white">
      <ConnectionBanner estadoConexion={estadoConexion} />

      <header className="glass flex items-center justify-between px-4 py-3 sticky top-0 z-40 rounded-none border-x-0 border-t-0">
        <span className="font-display font-semibold text-fiesta-dorado text-base sm:text-lg tracking-tight">
          🎉 Arranca el 2027
        </span>
        <div className="flex items-center gap-2 text-sm text-white/70">
          <span className="hidden sm:inline">{nombreCorto(usuario)}</span>
          <button
            onClick={cerrarSesion}
            className="text-xs bg-white/10 border border-white/10 px-3 py-1.5 rounded-full hover:bg-white/15 transition-colors"
          >
            Salir
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pb-24">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-40 p-3">
        <div className="glass-strong max-w-lg mx-auto rounded-2xl flex px-1.5 py-1.5">
          {ITEMS_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative flex-1 flex flex-col items-center gap-0.5 py-2 rounded-xl text-[11px] font-medium transition-colors ${
                  isActive ? 'text-fiesta-fondo' : 'text-white/65 hover:text-white/90'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute inset-0 rounded-xl bg-gradient-to-br from-fiesta-dorado to-fiesta-dorado2 shadow-[0_4px_16px_-2px_rgba(255,200,87,0.55)]" />
                  )}
                  <span className="relative text-lg leading-none">{item.icono}</span>
                  <span className="relative">{item.etiqueta}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
