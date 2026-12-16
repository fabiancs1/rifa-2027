import { forwardRef } from 'react'
import { numeroPuesto, formatoMoneda, formatoFecha } from '../lib/format'

const CartillaLienzo = forwardRef(function CartillaLienzo(
  { ancho, alto, config, puestos, mostrarNombres, actualizadoEn },
  ref
) {
  const libres = puestos.filter((p) => p.estado === 'libre').length

  return (
    <div
      ref={ref}
      style={{
        width: ancho,
        height: alto,
        background: 'radial-gradient(circle at 20% 0%, #26327a 0%, #0b1142 55%, #060818 100%)',
        display: 'flex',
        flexDirection: 'column',
        padding: 50,
        boxSizing: 'border-box',
        fontFamily: 'system-ui, Segoe UI, Roboto, sans-serif',
        color: '#f4f1e8',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, textAlign: 'center', fontSize: 190, opacity: 0.08, lineHeight: 1 }}>
        🎉 🎆 🥂 🎇 🎉
      </div>

      <div style={{ textAlign: 'center', marginBottom: 22, position: 'relative' }}>
        <div style={{ fontSize: 40 }}>🎉✨🎆</div>
        <div style={{ fontSize: 50, fontWeight: 800, color: '#f2c14e', lineHeight: 1.15, marginTop: 6 }}>{config.titulo}</div>
        <div style={{ fontSize: 30, fontWeight: 600, marginTop: 10 }}>{config.premio_texto}</div>
        <div style={{ fontSize: 26, marginTop: 6, color: '#fde9a8' }}>
          Puesto: {formatoMoneda(config.precio_puesto)}
        </div>
        <div style={{ fontSize: 22, marginTop: 4, color: '#d7dbf5' }}>
          Juega {formatoFecha(config.fecha_sorteo, { year: 'numeric', month: 'long', day: '2-digit', hour: undefined, minute: undefined })} · {config.loteria}
        </div>
        {config.numero_autorizacion && (
          <div style={{ fontSize: 16, marginTop: 4, color: '#9aa0cc' }}>Autorización No. {config.numero_autorizacion}</div>
        )}
      </div>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 90px)', gridAutoRows: '90px', gap: 8 }}>
          {puestos.map((p) => {
            const libre = p.estado === 'libre'
            const primerNombre = p.compra?.comprador_nombre?.split(' ')[0]
            return (
              <div
                key={p.numero}
                style={{
                  borderRadius: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: libre ? 'rgba(34,197,94,0.18)' : 'rgba(255,255,255,0.06)',
                  border: `2px solid ${libre ? '#22c55e' : 'rgba(255,255,255,0.25)'}`,
                }}
              >
                <span
                  style={{
                    fontSize: 28,
                    fontWeight: 800,
                    color: libre ? '#4ade80' : '#9ca3af',
                    textDecoration: libre ? 'none' : 'line-through',
                  }}
                >
                  {numeroPuesto(p.numero)}
                </span>
                {!libre && mostrarNombres && primerNombre && (
                  <span style={{ fontSize: 11, color: '#9ca3af', marginTop: -2 }}>{primerNombre}</span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: 20 }}>
        <div style={{ fontSize: 34, fontWeight: 800, color: '#f2c14e' }}>
          ¡Quedan {libres} puesto{libres === 1 ? '' : 's'} libre{libres === 1 ? '' : 's'}!
        </div>
        <div style={{ fontSize: 18, color: '#9aa0cc', marginTop: 8 }}>Actualizado: {actualizadoEn}</div>
      </div>
    </div>
  )
})

export default CartillaLienzo
