import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatoMoneda, formatoFechaCorta, numeroPuesto, enlaceWhatsapp } from '../lib/format'

export default function PanelPage({ puestos, config, vendedores }) {
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [filtroVendedor, setFiltroVendedor] = useState('todos')
  const [soloSinComprobante, setSoloSinComprobante] = useState(false)
  const [costoPremio, setCostoPremio] = useState(config.costo_premio)
  const [costoPermiso, setCostoPermiso] = useState(config.costo_permiso)
  const [guardandoCostos, setGuardandoCostos] = useState(false)
  const [historial, setHistorial] = useState([])

  useEffect(() => {
    setCostoPremio(config.costo_premio)
    setCostoPermiso(config.costo_permiso)
  }, [config.costo_premio, config.costo_permiso])

  useEffect(() => {
    supabase
      .from('historial')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data }) => setHistorial(data ?? []))
  }, [puestos.length])

  const metricas = useMemo(() => {
    const pagados = puestos.filter((p) => p.estado === 'pagado')
    const apartados = puestos.filter((p) => p.estado === 'apartado')
    const libres = puestos.filter((p) => p.estado === 'libre')
    const recaudado = pagados.length * config.precio_puesto
    const porCobrar = apartados.length * config.precio_puesto
    const gananciaEstimada = recaudado - (config.costo_premio ?? 0) - (config.costo_permiso ?? 0)

    const porVendedor = {}
    for (const p of [...pagados, ...apartados]) {
      const vid = p.compra?.vendedor_id
      if (!vid) continue
      if (!porVendedor[vid]) porVendedor[vid] = { ventas: 0, recaudado: 0 }
      porVendedor[vid].ventas += 1
      if (p.estado === 'pagado') porVendedor[vid].recaudado += config.precio_puesto
    }

    return { pagados, apartados, libres, recaudado, porCobrar, gananciaEstimada, porVendedor }
  }, [puestos, config])

  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return puestos.filter((p) => {
      if (filtroEstado !== 'todos' && p.estado !== filtroEstado) return false
      if (filtroVendedor !== 'todos' && p.compra?.vendedor_id !== filtroVendedor) return false
      if (soloSinComprobante) {
        const sinPago = !p.comprobantes.some((c) => c.tipo === 'pago')
        if (!(p.estado === 'pagado' && sinPago)) return false
      }
      if (texto) {
        const enNumero = numeroPuesto(p.numero).includes(texto)
        const enNombre = p.compra?.comprador_nombre?.toLowerCase().includes(texto)
        const enTelefono = p.compra?.comprador_telefono?.includes(texto)
        if (!enNumero && !enNombre && !enTelefono) return false
      }
      return true
    })
  }, [puestos, busqueda, filtroEstado, filtroVendedor, soloSinComprobante])

  async function guardarCostos(e) {
    e.preventDefault()
    setGuardandoCostos(true)
    await supabase
      .from('config')
      .update({ costo_premio: Number(costoPremio) || 0, costo_permiso: Number(costoPermiso) || 0 })
      .eq('id', 1)
    setGuardandoCostos(false)
  }

  function exportarCsv() {
    const filas = [['Puesto', 'Estado', 'Comprador', 'Teléfono', 'Medio de pago', 'Vendedor', 'Nota', 'Apartado', 'Pagado']]
    for (const p of puestos) {
      filas.push([
        numeroPuesto(p.numero),
        p.estado,
        p.compra?.comprador_nombre ?? '',
        p.compra?.comprador_telefono ?? '',
        p.compra?.medio_pago ?? '',
        vendedores[p.compra?.vendedor_id] ?? '',
        p.compra?.nota ?? '',
        p.fecha_apartado ? formatoFechaCorta(p.fecha_apartado) : '',
        p.fecha_pagado ? formatoFechaCorta(p.fecha_pagado) : '',
      ])
    }
    const csv = filas.map((f) => f.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rifa-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="p-4 space-y-5">
      <div className="grid grid-cols-3 gap-2">
        <Metrica etiqueta="Pagados" valor={metricas.pagados.length} color="text-fiesta-libre" />
        <Metrica etiqueta="Apartados" valor={metricas.apartados.length} color="text-fiesta-apartado" />
        <Metrica etiqueta="Libres" valor={metricas.libres.length} color="text-white" />
        <Metrica etiqueta="Recaudado" valor={formatoMoneda(metricas.recaudado)} ancho />
        <Metrica etiqueta="Por cobrar" valor={formatoMoneda(metricas.porCobrar)} ancho />
        <Metrica etiqueta="Ganancia estimada" valor={formatoMoneda(metricas.gananciaEstimada)} ancho destacado />
      </div>

      <div className="bg-white/5 rounded-xl p-3">
        <h3 className="text-sm font-bold text-fiesta-dorado mb-2">Por vendedor</h3>
        {Object.entries(vendedores).length === 0 && (
          <p className="text-xs text-white/50">Aún no has llenado la tabla "vendedores" (ver README).</p>
        )}
        <div className="space-y-1.5">
          {Object.entries(vendedores).map(([id, nombre]) => (
            <div key={id} className="flex justify-between text-sm">
              <span>{nombre}</span>
              <span className="text-white/70">
                {metricas.porVendedor[id]?.ventas ?? 0} ventas · {formatoMoneda(metricas.porVendedor[id]?.recaudado ?? 0)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={guardarCostos} className="bg-white/5 rounded-xl p-3">
        <h3 className="text-sm font-bold text-fiesta-dorado mb-2">Costos (editable)</h3>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div>
            <label className="text-xs text-white/60">Premio</label>
            <input
              type="number"
              value={costoPremio}
              onChange={(e) => setCostoPremio(e.target.value)}
              className="w-full rounded-lg bg-white/10 border border-white/20 px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-white/60">Permiso</label>
            <input
              type="number"
              value={costoPermiso}
              onChange={(e) => setCostoPermiso(e.target.value)}
              className="w-full rounded-lg bg-white/10 border border-white/20 px-2 py-1.5 text-sm"
            />
          </div>
        </div>
        <button disabled={guardandoCostos} className="w-full rounded-lg py-2 bg-fiesta-dorado text-fiesta-fondo font-bold text-sm">
          Guardar costos
        </button>
      </form>

      <div className="space-y-2">
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por número, nombre o teléfono…"
          className="w-full rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-sm"
        />
        <div className="flex gap-2 flex-wrap text-xs">
          <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="rounded-lg bg-white/10 border border-white/20 px-2 py-1.5">
            <option value="todos" className="bg-fiesta-fondo">Todos los estados</option>
            <option value="libre" className="bg-fiesta-fondo">Libres</option>
            <option value="apartado" className="bg-fiesta-fondo">Apartados</option>
            <option value="pagado" className="bg-fiesta-fondo">Pagados</option>
          </select>
          <select value={filtroVendedor} onChange={(e) => setFiltroVendedor(e.target.value)} className="rounded-lg bg-white/10 border border-white/20 px-2 py-1.5">
            <option value="todos" className="bg-fiesta-fondo">Todos los vendedores</option>
            {Object.entries(vendedores).map(([id, nombre]) => (
              <option key={id} value={id} className="bg-fiesta-fondo">{nombre}</option>
            ))}
          </select>
          <label className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white/10">
            <input type="checkbox" checked={soloSinComprobante} onChange={(e) => setSoloSinComprobante(e.target.checked)} />
            Pagados sin comprobante
          </label>
          <button onClick={exportarCsv} className="ml-auto px-3 py-1.5 rounded-lg bg-fiesta-dorado text-fiesta-fondo font-bold">
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        {filtrados
          .filter((p) => p.estado !== 'libre')
          .map((p) => (
            <div key={p.numero} className="bg-white/5 rounded-lg p-2.5 flex items-center justify-between text-sm">
              <div>
                <span className="font-bold text-fiesta-dorado">{numeroPuesto(p.numero)}</span>{' '}
                {p.compra?.comprador_nombre}{' '}
                <span className="text-xs text-white/50">({p.estado})</span>
              </div>
              {p.compra?.comprador_telefono && (
                <a
                  href={enlaceWhatsapp(
                    p.compra.comprador_telefono,
                    `Hola ${p.compra.comprador_nombre}, te escribo de la rifa "${config.titulo}" por el puesto ${numeroPuesto(p.numero)} (${formatoMoneda(config.precio_puesto)}).`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#25D366] text-xs font-bold"
                >
                  WhatsApp
                </a>
              )}
            </div>
          ))}
        {filtrados.filter((p) => p.estado !== 'libre').length === 0 && (
          <p className="text-white/40 text-sm text-center py-4">No hay resultados con esos filtros.</p>
        )}
      </div>

      <div>
        <h3 className="text-sm font-bold text-fiesta-dorado mb-2">Historial de cambios</h3>
        <div className="space-y-1 max-h-72 overflow-y-auto text-xs text-white/70">
          {historial.map((h) => (
            <div key={h.id} className="flex justify-between border-b border-white/5 py-1">
              <span>
                {h.puesto_numero !== null ? `Puesto ${numeroPuesto(h.puesto_numero)} — ` : ''}
                {h.accion}
                {h.detalle?.de && h.detalle?.a ? ` (${h.detalle.de} → ${h.detalle.a})` : ''}
              </span>
              <span className="text-white/40">{formatoFechaCorta(h.created_at)}</span>
            </div>
          ))}
          {historial.length === 0 && <p className="text-white/40">Sin movimientos todavía.</p>}
        </div>
      </div>
    </div>
  )
}

function Metrica({ etiqueta, valor, color = 'text-white', ancho = false, destacado = false }) {
  return (
    <div className={`bg-white/5 rounded-xl p-3 text-center ${ancho ? 'col-span-1' : ''} ${destacado ? 'border border-fiesta-dorado' : ''}`}>
      <div className={`text-lg font-bold ${color}`}>{valor}</div>
      <div className="text-[11px] text-white/60">{etiqueta}</div>
    </div>
  )
}
