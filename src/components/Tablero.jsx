import { useMemo, useState } from 'react'
import { numeroPuesto, horasDesde } from '../lib/format'
import PuestoModal from './PuestoModal'
import AsignarForm from './AsignarForm'

const ESTILO_ESTADO = {
  libre: 'bg-fiesta-libre/15 backdrop-blur-sm border-fiesta-libre/70 text-fiesta-libre shadow-[0_0_14px_-6px_rgba(52,211,153,0.7)]',
  apartado: 'bg-fiesta-apartado/20 backdrop-blur-sm border-fiesta-apartado/70 text-fiesta-apartado',
  pagado: 'bg-white/5 backdrop-blur-sm border-fiesta-pagado/50 text-white/55 line-through decoration-2',
}

export default function Tablero({ puestos, config, ventasCerradas }) {
  const [modoSeleccion, setModoSeleccion] = useState(false)
  const [seleccionados, setSeleccionados] = useState(() => new Set())
  const [puestoAbierto, setPuestoAbierto] = useState(null)
  const [mostrarAsignar, setMostrarAsignar] = useState(false)

  const libres = useMemo(() => puestos.filter((p) => p.estado === 'libre').length, [puestos])

  function alTocar(puesto) {
    if (modoSeleccion) {
      if (puesto.estado !== 'libre') return
      setSeleccionados((anterior) => {
        const nuevo = new Set(anterior)
        if (nuevo.has(puesto.numero)) nuevo.delete(puesto.numero)
        else nuevo.add(puesto.numero)
        return nuevo
      })
    } else {
      setPuestoAbierto(puesto)
    }
  }

  function salirModoSeleccion() {
    setModoSeleccion(false)
    setSeleccionados(new Set())
  }

  return (
    <div className="p-3">
      <div className="glass rounded-2xl px-4 py-3 flex items-center justify-between mb-4 gap-2">
        <div className="text-sm text-white/70">
          <span className="font-display text-xl font-bold text-fiesta-libre">{libres}</span> libres de {puestos.length}
        </div>
        {!ventasCerradas && (
          <button
            onClick={() => (modoSeleccion ? salirModoSeleccion() : setModoSeleccion(true))}
            className={`text-xs px-3.5 py-1.5 rounded-full font-medium transition-colors ${
              modoSeleccion ? 'bg-fiesta-rojo text-white' : 'bg-white/10 text-white/80 hover:bg-white/15'
            }`}
          >
            {modoSeleccion ? 'Cancelar selección' : 'Seleccionar varios'}
          </button>
        )}
      </div>

      {ventasCerradas && (
        <div className="glass border-fiesta-rojo/50 text-fiesta-rojo text-sm rounded-2xl px-4 py-3 mb-4">
          Las ventas están cerradas. Ya no se pueden apartar ni vender puestos nuevos.
        </div>
      )}

      <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
        {puestos.map((p) => {
          const seleccionado = seleccionados.has(p.numero)
          const vencido = p.estado === 'apartado' && horasDesde(p.fecha_apartado) > 24
          return (
            <button
              key={p.numero}
              onClick={() => alTocar(p)}
              className={`aspect-square rounded-lg border flex items-center justify-center text-xs sm:text-sm font-bold relative transition-transform active:scale-95
                ${ESTILO_ESTADO[p.estado]}
                ${seleccionado ? 'ring-2 ring-fiesta-dorado' : ''}
                ${vencido ? 'animate-pulse ring-1 ring-fiesta-rojo' : ''}
              `}
              title={p.compra ? p.compra.comprador_nombre : 'Libre'}
            >
              {numeroPuesto(p.numero)}
              {vencido && <span className="absolute -top-1 -right-1 text-[10px]">⚠️</span>}
              {p.estado === 'pagado' && <span className="absolute -top-1 -right-1 text-[10px]">✅</span>}
            </button>
          )
        })}
      </div>

      <div className="glass rounded-2xl px-4 py-3 flex gap-3 mt-4 text-[11px] text-white/70 flex-wrap">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-fiesta-libre inline-block shadow-[0_0_8px_rgba(52,211,153,0.8)]" /> Libre
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-fiesta-apartado inline-block" /> Apartado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-fiesta-pagado inline-block" /> Pagado
        </span>
        <span className="flex items-center gap-1">⚠️ Apartado hace más de 24 h sin pagar</span>
      </div>

      {modoSeleccion && seleccionados.size > 0 && (
        <button
          onClick={() => setMostrarAsignar(true)}
          className="btn-gold fixed bottom-24 left-1/2 -translate-x-1/2 font-display font-semibold px-6 py-3.5 rounded-full z-40 transition-transform active:scale-95"
        >
          Asignar {seleccionados.size} puesto{seleccionados.size > 1 ? 's' : ''}
        </button>
      )}

      {puestoAbierto && (
        <PuestoModal
          puesto={puestoAbierto}
          config={config}
          ventasCerradas={ventasCerradas}
          alCerrar={() => setPuestoAbierto(null)}
        />
      )}

      {mostrarAsignar && (
        <AsignarForm
          numeros={[...seleccionados]}
          config={config}
          alCerrar={() => setMostrarAsignar(false)}
          alTerminar={() => {
            setMostrarAsignar(false)
            salirModoSeleccion()
          }}
        />
      )}
    </div>
  )
}
