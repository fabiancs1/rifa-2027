import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import { numeroPuesto, formatoFecha, formatoMoneda, enlaceWhatsapp } from '../lib/format'
import AsignarForm from './AsignarForm'
import ComprobanteUploader from './ComprobanteUploader'

const MEDIOS_PAGO = [
  { valor: 'nequi', etiqueta: 'Nequi' },
  { valor: 'daviplata', etiqueta: 'Daviplata' },
  { valor: 'bancolombia', etiqueta: 'Bancolombia' },
  { valor: 'efectivo', etiqueta: 'Efectivo' },
  { valor: 'otro', etiqueta: 'Otro' },
]

export default function PuestoModal({ puesto, config, ventasCerradas, alCerrar }) {
  const { usuario } = useAuth()
  const [mostrarApartar, setMostrarApartar] = useState(false)
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [confirmLiberar, setConfirmLiberar] = useState(false)
  const [moviendoA, setMoviendoA] = useState('')
  const [mostrandoMover, setMostrandoMover] = useState(false)
  const [avisoPago, setAvisoPago] = useState(false)

  const [campos, setCampos] = useState({
    nombre: puesto.compra?.comprador_nombre ?? '',
    telefono: puesto.compra?.comprador_telefono ?? '',
    medioPago: puesto.compra?.medio_pago ?? 'nequi',
    nota: puesto.compra?.nota ?? '',
  })

  if (puesto.estado === 'libre') {
    return (
      <div className="fixed inset-0 bg-black/70 z-50 flex items-end sm:items-center justify-center" onClick={alCerrar}>
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-fiesta-fondo2 w-full sm:max-w-sm sm:rounded-2xl rounded-t-2xl p-5"
        >
          <h2 className="text-lg font-bold text-fiesta-dorado mb-1">Puesto {numeroPuesto(puesto.numero)}</h2>
          <p className="text-white/70 mb-4">Está libre — {formatoMoneda(config.precio_puesto)}</p>
          {ventasCerradas ? (
            <p className="text-fiesta-rojo text-sm mb-3">Las ventas están cerradas.</p>
          ) : (
            <button
              onClick={() => setMostrarApartar(true)}
              className="w-full rounded-lg py-2.5 bg-fiesta-dorado text-fiesta-fondo font-bold mb-2"
            >
              Apartar este puesto
            </button>
          )}
          <button onClick={alCerrar} className="w-full rounded-lg py-2.5 bg-white/10">
            Cerrar
          </button>
        </div>

        {mostrarApartar && (
          <AsignarForm
            numeros={[puesto.numero]}
            config={config}
            alCerrar={() => setMostrarApartar(false)}
            alTerminar={() => {
              setMostrarApartar(false)
              alCerrar()
            }}
          />
        )}
      </div>
    )
  }

  const compraId = puesto.compra_id
  const tienePagoAdjunto = puesto.comprobantes.some((c) => c.tipo === 'pago')

  async function guardarEdicion(e) {
    e.preventDefault()
    setGuardando(true)
    setError('')
    const { error: errorUpdate } = await supabase
      .from('compras')
      .update({
        comprador_nombre: campos.nombre.trim(),
        comprador_telefono: campos.telefono.trim() || null,
        medio_pago: campos.medioPago,
        nota: campos.nota.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', compraId)
    setGuardando(false)
    if (errorUpdate) setError('No se pudo guardar.')
    else setEditando(false)
  }

  async function cambiarEstado(nuevoEstado) {
    setGuardando(true)
    setError('')
    const campo = nuevoEstado === 'pagado' ? { fecha_pagado: new Date().toISOString() } : { fecha_apartado: new Date().toISOString() }
    const { error: errorUpdate } = await supabase
      .from('puestos')
      .update({ estado: nuevoEstado, ...campo, updated_at: new Date().toISOString() })
      .eq('numero', puesto.numero)
    setGuardando(false)
    setAvisoPago(false)
    if (errorUpdate) setError('No se pudo actualizar el estado.')
  }

  function alMarcarPagado() {
    if (!tienePagoAdjunto && campos.medioPago !== 'efectivo') {
      setAvisoPago(true)
      return
    }
    cambiarEstado('pagado')
  }

  async function liberar() {
    setGuardando(true)
    const { error: errorRpc } = await supabase.rpc('liberar_puesto', { p_numero: puesto.numero })
    setGuardando(false)
    if (errorRpc) setError('No se pudo liberar.')
    else alCerrar()
  }

  async function moverPuesto() {
    const destino = Number(moviendoA)
    if (Number.isNaN(destino) || destino < 0 || destino > 99) {
      setError('Escribe un número de puesto válido (00 a 99).')
      return
    }
    setGuardando(true)
    setError('')
    const { error: errorRpc } = await supabase.rpc('mover_puesto', { p_origen: puesto.numero, p_destino: destino })
    setGuardando(false)
    if (errorRpc) {
      setError(
        errorRpc.message.includes('destino_ocupado')
          ? `El puesto ${numeroPuesto(destino)} ya está ocupado.`
          : 'No se pudo mover el puesto.'
      )
    } else {
      alCerrar()
    }
  }

  const mensajeCobro = `Hola ${campos.nombre}, te escribo de la rifa "${config.titulo}" para recordarte el pago del puesto${
    ''
  } ${numeroPuesto(puesto.numero)} por ${formatoMoneda(config.precio_puesto)}. ¡Gracias! 🎉`

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-end sm:items-center justify-center" onClick={alCerrar}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-fiesta-fondo2 w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl p-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-bold text-fiesta-dorado">Puesto {numeroPuesto(puesto.numero)}</h2>
          <span
            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              puesto.estado === 'pagado' ? 'bg-fiesta-libre/30 text-fiesta-libre' : 'bg-fiesta-apartado/30 text-fiesta-apartado'
            }`}
          >
            {puesto.estado === 'pagado' ? 'Pagado' : 'Apartado'}
          </span>
        </div>
        <p className="text-white/50 text-xs mb-3">
          {puesto.estado === 'pagado' ? `Pagó el ${formatoFecha(puesto.fecha_pagado)}` : `Apartado el ${formatoFecha(puesto.fecha_apartado)}`}
        </p>

        {!editando ? (
          <div className="mb-3 text-sm space-y-1">
            <p>
              <span className="text-white/50">Nombre: </span>
              {campos.nombre}
            </p>
            {campos.telefono && (
              <p>
                <span className="text-white/50">Teléfono: </span>
                {campos.telefono}
              </p>
            )}
            <p>
              <span className="text-white/50">Medio de pago: </span>
              {MEDIOS_PAGO.find((m) => m.valor === campos.medioPago)?.etiqueta}
            </p>
            {campos.nota && (
              <p>
                <span className="text-white/50">Nota: </span>
                {campos.nota}
              </p>
            )}
            <button onClick={() => setEditando(true)} className="text-fiesta-dorado text-xs underline mt-1">
              Editar datos
            </button>
          </div>
        ) : (
          <form onSubmit={guardarEdicion} className="mb-3 space-y-2">
            <input
              value={campos.nombre}
              onChange={(e) => setCampos({ ...campos, nombre: e.target.value })}
              className="w-full rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-sm"
              placeholder="Nombre"
            />
            <input
              value={campos.telefono}
              onChange={(e) => setCampos({ ...campos, telefono: e.target.value })}
              className="w-full rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-sm"
              placeholder="Teléfono"
            />
            <select
              value={campos.medioPago}
              onChange={(e) => setCampos({ ...campos, medioPago: e.target.value })}
              className="w-full rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-sm"
            >
              {MEDIOS_PAGO.map((m) => (
                <option key={m.valor} value={m.valor} className="bg-fiesta-fondo">
                  {m.etiqueta}
                </option>
              ))}
            </select>
            <input
              value={campos.nota}
              onChange={(e) => setCampos({ ...campos, nota: e.target.value })}
              className="w-full rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-sm"
              placeholder="Nota"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditando(false)} className="flex-1 rounded-lg py-2 bg-white/10 text-sm">
                Cancelar
              </button>
              <button disabled={guardando} className="flex-1 rounded-lg py-2 bg-fiesta-dorado text-fiesta-fondo font-bold text-sm">
                Guardar
              </button>
            </div>
          </form>
        )}

        <ComprobanteUploader
          compraId={compraId}
          tipo="pedido"
          etiqueta="Captura del pedido"
          comprobantes={puesto.comprobantes}
          usuarioId={usuario.id}
        />
        <ComprobanteUploader
          compraId={compraId}
          tipo="pago"
          etiqueta="Captura del pago"
          comprobantes={puesto.comprobantes}
          usuarioId={usuario.id}
        />

        {error && <p className="text-fiesta-rojo text-sm mb-2">{error}</p>}

        {avisoPago && (
          <div className="bg-fiesta-apartado/20 border border-fiesta-apartado rounded-lg p-3 mb-3 text-sm">
            <p className="mb-2">No hay captura de pago y el medio no es efectivo. ¿Marcar como pagado de todas formas?</p>
            <div className="flex gap-2">
              <button onClick={() => setAvisoPago(false)} className="flex-1 rounded-lg py-2 bg-white/10 text-xs">
                Cancelar
              </button>
              <button onClick={() => cambiarEstado('pagado')} className="flex-1 rounded-lg py-2 bg-fiesta-apartado text-fiesta-fondo text-xs font-bold">
                Marcar sin comprobante
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 mb-2">
          {puesto.estado === 'pagado' ? (
            <button onClick={() => cambiarEstado('apartado')} disabled={guardando} className="rounded-lg py-2 bg-white/10 text-sm">
              Volver a apartado
            </button>
          ) : (
            <button onClick={alMarcarPagado} disabled={guardando} className="rounded-lg py-2 bg-fiesta-libre text-fiesta-fondo font-bold text-sm">
              Marcar pagado
            </button>
          )}
          <a
            href={campos.telefono ? enlaceWhatsapp(campos.telefono, mensajeCobro) : undefined}
            target="_blank"
            rel="noreferrer"
            className={`rounded-lg py-2 text-sm text-center font-medium ${
              campos.telefono ? 'bg-[#25D366] text-fiesta-fondo' : 'bg-white/5 text-white/30 pointer-events-none'
            }`}
          >
            WhatsApp
          </a>
        </div>

        {!mostrandoMover ? (
          <button onClick={() => setMostrandoMover(true)} className="w-full rounded-lg py-2 bg-white/10 text-sm mb-2">
            Cambiar de puesto
          </button>
        ) : (
          <div className="flex gap-2 mb-2">
            <input
              value={moviendoA}
              onChange={(e) => setMoviendoA(e.target.value)}
              placeholder="Nuevo número (00-99)"
              className="flex-1 rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-sm"
            />
            <button onClick={moverPuesto} disabled={guardando} className="rounded-lg px-4 bg-fiesta-dorado text-fiesta-fondo text-sm font-bold">
              Mover
            </button>
          </div>
        )}

        {!confirmLiberar ? (
          <button onClick={() => setConfirmLiberar(true)} className="w-full rounded-lg py-2 bg-fiesta-rojo/20 text-fiesta-rojo text-sm mb-2">
            Liberar puesto
          </button>
        ) : (
          <div className="bg-fiesta-rojo/20 border border-fiesta-rojo rounded-lg p-3 mb-2 text-sm">
            <p className="mb-2">¿Seguro que quieres liberar este puesto? Se perderá la asignación.</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmLiberar(false)} className="flex-1 rounded-lg py-2 bg-white/10 text-xs">
                No
              </button>
              <button onClick={liberar} disabled={guardando} className="flex-1 rounded-lg py-2 bg-fiesta-rojo text-white text-xs font-bold">
                Sí, liberar
              </button>
            </div>
          </div>
        )}

        <button onClick={alCerrar} className="w-full rounded-lg py-2.5 bg-white/10 mt-1">
          Cerrar
        </button>
      </div>
    </div>
  )
}
