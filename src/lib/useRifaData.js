import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'

const CONFIG_POR_DEFECTO = {
  id: 1,
  titulo: 'Arranca el 2027 con toda',
  premio_texto: 'Premio por valor de $1.000.000',
  precio_puesto: 20000,
  total_puestos: 100,
  loteria: 'Lotería de Boyacá',
  regla_sorteo:
    'Gana el puesto cuyo número coincida con las dos últimas cifras del premio mayor. Si ese puesto no está pagado, no hay ganador y se aplica esta misma regla.',
  fecha_sorteo: '2027-01-09T20:00:00-05:00',
  fecha_cierre_ventas: '2027-01-08T18:00:00-05:00',
  numero_autorizacion: null,
  costo_premio: 1000000,
  costo_permiso: 0,
}

export function useRifaData() {
  const [config, setConfig] = useState(CONFIG_POR_DEFECTO)
  const [compras, setCompras] = useState({}) // id -> compra
  const [puestos, setPuestos] = useState([]) // 100 filas crudas
  const [comprobantesPorCompra, setComprobantesPorCompra] = useState({})
  const [sorteo, setSorteo] = useState(null)
  const [vendedores, setVendedores] = useState({}) // id -> nombre
  const [cargando, setCargando] = useState(true)
  const [estadoConexion, setEstadoConexion] = useState('conectando') // conectando | conectado | desconectado
  const [error, setError] = useState(null)
  const refrescarTimeout = useRef(null)

  const cargarTodo = useCallback(async () => {
    let resConfig, resPuestos, resCompras, resComprobantes, resSorteo, resVendedores
    try {
      // Nota: con la red caída, las consultas de supabase-js a veces ni
      // resuelven ni rechazan (se quedan colgadas). Por eso esto corre
      // contra un límite de tiempo: sin esto, la app se quedaría en
      // "Cargando…" para siempre en vez de avisar que se perdió la conexión.
      const limite = new Promise((_, rechazar) => setTimeout(() => rechazar(new Error('tiempo_agotado')), 12000))
      ;[resConfig, resPuestos, resCompras, resComprobantes, resSorteo, resVendedores] = await Promise.race([
        Promise.all([
          supabase.from('config').select('*').eq('id', 1).maybeSingle(),
          supabase.from('puestos').select('*').order('numero'),
          supabase.from('compras').select('*'),
          supabase.from('comprobantes').select('*').order('created_at', { ascending: false }),
          supabase.from('sorteo').select('*').eq('id', 1).maybeSingle(),
          supabase.from('vendedores').select('*'),
        ]),
        limite,
      ])
    } catch {
      // Sin red o Supabase inalcanzable: no se traba en "Cargando…", se
      // muestra lo último que haya en memoria y el banner de desconexión.
      setEstadoConexion('desconectado')
      setCargando(false)
      return
    }

    if (resConfig.error) setError(resConfig.error.message)
    else if (resConfig.data) setConfig(resConfig.data)

    if (resPuestos.error) setError(resPuestos.error.message)
    else setPuestos(resPuestos.data ?? [])

    if (resCompras.error) setError(resCompras.error.message)
    else {
      const mapa = {}
      for (const c of resCompras.data ?? []) mapa[c.id] = c
      setCompras(mapa)
    }

    if (resComprobantes.error) setError(resComprobantes.error.message)
    else {
      const mapa = {}
      for (const c of resComprobantes.data ?? []) {
        if (!mapa[c.compra_id]) mapa[c.compra_id] = []
        mapa[c.compra_id].push(c)
      }
      setComprobantesPorCompra(mapa)
    }

    if (!resSorteo.error) setSorteo(resSorteo.data)

    if (!resVendedores.error) {
      const mapa = {}
      for (const v of resVendedores.data ?? []) mapa[v.id] = v.nombre
      setVendedores(mapa)
    }

    setCargando(false)
  }, [])

  const refrescarConDebounce = useCallback(() => {
    clearTimeout(refrescarTimeout.current)
    refrescarTimeout.current = setTimeout(cargarTodo, 150)
  }, [cargarTodo])

  useEffect(() => {
    cargarTodo()

    const canal = supabase
      .channel('rifa-cambios')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'puestos' }, refrescarConDebounce)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'compras' }, refrescarConDebounce)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comprobantes' }, refrescarConDebounce)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sorteo' }, refrescarConDebounce)
      .subscribe((estado) => {
        if (estado === 'SUBSCRIBED') setEstadoConexion('conectado')
        else if (estado === 'TIMED_OUT' || estado === 'CHANNEL_ERROR' || estado === 'CLOSED') {
          setEstadoConexion('desconectado')
        }
      })

    const alVolverOnline = () => setEstadoConexion('conectado')
    const alPerderConexion = () => setEstadoConexion('desconectado')
    window.addEventListener('online', alVolverOnline)
    window.addEventListener('offline', alPerderConexion)

    return () => {
      supabase.removeChannel(canal)
      window.removeEventListener('online', alVolverOnline)
      window.removeEventListener('offline', alPerderConexion)
      clearTimeout(refrescarTimeout.current)
    }
  }, [cargarTodo, refrescarConDebounce])

  const puestosEnriquecidos = puestos.map((p) => {
    const compra = p.compra_id ? compras[p.compra_id] : null
    const comprobantes = p.compra_id ? comprobantesPorCompra[p.compra_id] ?? [] : []
    return { ...p, compra, comprobantes }
  })

  return {
    config,
    puestos: puestosEnriquecidos,
    compras,
    sorteo,
    vendedores,
    cargando,
    error,
    estadoConexion,
    recargar: cargarTodo,
  }
}
