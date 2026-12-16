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
        background:
          'radial-gradient(60% 40% at 10% -5%, rgba(255,200,87,0.22) 0%, transparent 60%),' +
          'radial-gradient(55% 40% at 105% 15%, rgba(255,77,141,0.18) 0%, transparent 60%),' +
          'linear-gradient(165deg, #1b1454 0%, #0a0a23 55%, #060614 100%)',
        display: 'flex',
        flexDirection: 'column',
        padding: 50,
        boxSizing: 'border-box',
        fontFamily: 'Inter, system-ui, Segoe UI, Roboto, sans-serif',
        color: '#f3f1ff',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, textAlign: 'center', fontSize: 190, opacity: 0.07, lineHeight: 1 }}>
        🎉 🎆 🥂 🎇 🎉
      </div>

      <div style={{ textAlign: 'center', marginBottom: 22, position: 'relative' }}>
        <div style={{ fontSize: 40 }}>🎉✨🎆</div>
        <div
          style={{
            fontFamily: '"Baloo 2", Inter, system-ui, sans-serif',
            fontSize: 52,
            fontWeight: 700,
            color: '#ffc857',
            lineHeight: 1.15,
            marginTop: 6,
          }}
        >
          {config.titulo}
        </div>
        <div style={{ fontSize: 30, fontWeight: 600, marginTop: 10 }}>{config.premio_texto}</div>
        <div style={{ fontSize: 26, marginTop: 6, color: '#ffdfa0' }}>
          Puesto: {formatoMoneda(config.precio_puesto)}
        </div>
        <div style={{ fontSize: 22, marginTop: 4, color: '#c9cdf5' }}>
          Juega {formatoFecha(config.fecha_sorteo, { year: 'numeric', month: 'long', day: '2-digit', hour: undefined, minute: undefined })} · {config.loteria}
        </div>
        {config.numero_autorizacion && (
          <div style={{ fontSize: 16, marginTop: 4, color: '#9a9fd4' }}>Autorización No. {config.numero_autorizacion}</div>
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
                  borderRadius: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: libre ? 'rgba(52,211,153,0.16)' : 'rgba(255,255,255,0.05)',
                  border: `2px solid ${libre ? '#34d399' : 'rgba(255,255,255,0.22)'}`,
                }}
              >
                <span
                  style={{
                    fontFamily: '"Baloo 2", Inter, system-ui, sans-serif',
                    fontSize: 28,
                    fontWeight: 700,
                    color: libre ? '#34d399' : '#8890b5',
                    textDecoration: libre ? 'none' : 'line-through',
                  }}
                >
                  {numeroPuesto(p.numero)}
                </span>
                {!libre && mostrarNombres && primerNombre && (
                  <span style={{ fontSize: 11, color: '#8890b5', marginTop: -2 }}>{primerNombre}</span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: 20 }}>
        <div style={{ fontFamily: '"Baloo 2", Inter, system-ui, sans-serif', fontSize: 36, fontWeight: 700, color: '#ffc857' }}>
          ¡Quedan {libres} puesto{libres === 1 ? '' : 's'} libre{libres === 1 ? '' : 's'}!
        </div>
        <div style={{ fontSize: 18, color: '#9a9fd4', marginTop: 8 }}>Actualizado: {actualizadoEn}</div>
      </div>
    </div>
  )
})

export default CartillaLienzo
