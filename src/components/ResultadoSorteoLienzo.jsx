import { forwardRef } from 'react'
import { numeroPuesto, formatoFecha } from '../lib/format'

const ResultadoSorteoLienzo = forwardRef(function ResultadoSorteoLienzo(
  { config, sorteo, puestoGanador, nombreResponsable },
  ref
) {
  const hayGanador = puestoGanador?.estado === 'pagado'

  return (
    <div
      ref={ref}
      style={{
        width: 1080,
        height: 1350,
        background:
          'radial-gradient(55% 40% at 50% -5%, rgba(255,200,87,0.22) 0%, transparent 60%),' +
          'radial-gradient(50% 35% at 100% 100%, rgba(255,77,141,0.16) 0%, transparent 60%),' +
          'linear-gradient(165deg, #1b1454 0%, #0a0a23 55%, #060614 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 70,
        boxSizing: 'border-box',
        color: '#f3f1ff',
        fontFamily: 'Inter, system-ui, Segoe UI, Roboto, sans-serif',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 60 }}>🎉🎆🥳</div>
      <div style={{ fontFamily: '"Baloo 2", Inter, sans-serif', fontSize: 44, fontWeight: 700, color: '#ffc857', marginTop: 10 }}>
        {config.titulo}
      </div>
      <div style={{ fontSize: 26, marginTop: 6, color: '#c9cdf5' }}>Resultado del sorteo — {config.loteria}</div>

      <div style={{ fontSize: 24, marginTop: 30, color: '#9a9fd4' }}>Número de lotería</div>
      <div style={{ fontSize: 40, fontWeight: 700 }}>{sorteo?.numero_loteria}</div>

      <div style={{ fontSize: 24, marginTop: 24, color: '#9a9fd4' }}>Dos últimas cifras</div>
      <div
        style={{
          fontFamily: '"Baloo 2", Inter, sans-serif',
          fontSize: 140,
          fontWeight: 700,
          color: '#ffc857',
          lineHeight: 1,
          margin: '10px 0',
        }}
      >
        {numeroPuesto(sorteo?.dos_cifras ?? 0)}
      </div>

      {hayGanador ? (
        <>
          <div style={{ fontSize: 30, fontWeight: 700, color: '#34d399', marginTop: 10 }}>¡Tenemos ganador!</div>
          <div style={{ fontFamily: '"Baloo 2", Inter, sans-serif', fontSize: 36, fontWeight: 700, marginTop: 6 }}>
            {puestoGanador.compra?.comprador_nombre}
          </div>
        </>
      ) : (
        <div style={{ fontSize: 24, color: '#fca5a5', marginTop: 10, maxWidth: 820 }}>
          Ese puesto no estaba pagado. {config.regla_sorteo}
        </div>
      )}

      <div style={{ fontSize: 18, color: '#9a9fd4', marginTop: 40 }}>
        Responsable del sorteo: {nombreResponsable || '—'}
        <br />
        {formatoFecha(sorteo?.created_at)}
      </div>
    </div>
  )
})

export default ResultadoSorteoLienzo
