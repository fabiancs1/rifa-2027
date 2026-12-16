import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/AuthContext'
import { useRifaData } from './lib/useRifaData'
import Login from './components/Login'
import Layout from './components/Layout'
import Tablero from './components/Tablero'
import PanelPage from './pages/PanelPage'
import CartillaPage from './pages/CartillaPage'
import SorteoPage from './pages/SorteoPage'
import ConfigPage from './pages/ConfigPage'

function AppAutenticada() {
  const datos = useRifaData()
  const ventasCerradas = new Date() > new Date(datos.config.fecha_cierre_ventas)

  if (datos.cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        <div className="glass rounded-2xl px-6 py-4 font-display text-fiesta-dorado animate-pulse">Cargando…</div>
      </div>
    )
  }

  return (
    <Routes>
      <Route element={<Layout estadoConexion={datos.estadoConexion} />}>
        <Route index element={<Tablero puestos={datos.puestos} config={datos.config} ventasCerradas={ventasCerradas} />} />
        <Route path="panel" element={<PanelPage puestos={datos.puestos} config={datos.config} vendedores={datos.vendedores} />} />
        <Route path="cartilla" element={<CartillaPage puestos={datos.puestos} config={datos.config} />} />
        <Route
          path="sorteo"
          element={<SorteoPage puestos={datos.puestos} config={datos.config} sorteo={datos.sorteo} vendedores={datos.vendedores} />}
        />
        <Route path="config" element={<ConfigPage config={datos.config} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

function Portal() {
  const { usuario, cargando } = useAuth()

  if (cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        <div className="glass rounded-2xl px-6 py-4 font-display text-fiesta-dorado animate-pulse">Cargando…</div>
      </div>
    )
  }

  return usuario ? <AppAutenticada /> : <Login />
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Portal />
      </HashRouter>
    </AuthProvider>
  )
}
