import { useMemo, useState } from 'react'
import { numeroPuesto, horasDesde } from '../lib/format'
import PuestoModal from './PuestoModal'
import AsignarForm from './AsignarForm'

const ESTILO_ESTADO = {
  libre: 'bg-fiesta-libre/20 border-fiesta-libre text-fiesta-libre',
  apartado: 'bg-fiesta-apartado/25 border-fiesta-apartado text-fiesta-apartado',
  pagado: 'bg-fiesta-pagado/30 border-fiesta-pagado text-white/70 line-through decoration-2',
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
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="text-sm text-white/70">
          <span className="text-fiesta-libre font-bold">{libres}</span> libres de {puestos.length}
        </div>
        {!ventasCerradas && (
          <button
            onClick={() => (modoSeleccion ? salirModoSeleccion() : setModoSeleccion(true))}
            className={`text-xs px-3 py-1.5 rounded-full font-medium ${
              modoSeleccion ? 'bg-fiesta-rojo text-white' : 'bg-white/10 text-white/80'
            }`}
          >
            {modoSeleccion ? 'Cancelar selección' : 'Seleccionar varios'}
          </button>
        )}
      </div>

      {ventasCerradas && (
        <div className="bg-fiesta-rojo/20 border border-fiesta-rojo text-fiesta-rojo text-sm rounded-lg px-3 py-2 mb-3">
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
              className={`aspect-square rounded-md border flex items-center justify-center text-xs sm:text-sm font-bold relative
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

      <div className="flex gap-3 mt-4 text-[11px] text-white/70 flex-wrap">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-fiesta-libre/60 inline-block" /> Libre
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-fiesta-apartado/60 inline-block" /> Apartado
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-fiesta-pagado/60 inline-block" /> Pagado
        </span>
        <span className="flex items-center gap-1">⚠️ Apartado hace más de 24 h sin pagar</span>
      </div>

      {modoSeleccion && seleccionados.size > 0 && (
        <button
          onClick={() => setMostrarAsignar(true)}
          className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-fiesta-dorado text-fiesta-fondo font-bold px-5 py-3 rounded-full shadow-xl z-40"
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
