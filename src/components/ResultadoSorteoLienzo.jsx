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
        background: 'radial-gradient(circle at 50% 0%, #26327a 0%, #0b1142 55%, #060818 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 70,
        boxSizing: 'border-box',
        color: '#f4f1e8',
        fontFamily: 'system-ui, Segoe UI, Roboto, sans-serif',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 60 }}>🎉🎆🥳</div>
      <div style={{ fontSize: 42, fontWeight: 700, color: '#f2c14e', marginTop: 10 }}>{config.titulo}</div>
      <div style={{ fontSize: 26, marginTop: 6, color: '#d7dbf5' }}>Resultado del sorteo — {config.loteria}</div>

      <div style={{ fontSize: 24, marginTop: 30, color: '#9aa0cc' }}>Número de lotería</div>
      <div style={{ fontSize: 40, fontWeight: 700 }}>{sorteo?.numero_loteria}</div>

      <div style={{ fontSize: 24, marginTop: 24, color: '#9aa0cc' }}>Dos últimas cifras</div>
      <div
        style={{
          fontSize: 140,
          fontWeight: 800,
          color: '#f2c14e',
          lineHeight: 1,
          margin: '10px 0',
        }}
      >
        {numeroPuesto(sorteo?.dos_cifras ?? 0)}
      </div>

      {hayGanador ? (
        <>
          <div style={{ fontSize: 30, fontWeight: 700, color: '#4ade80', marginTop: 10 }}>¡Tenemos ganador!</div>
          <div style={{ fontSize: 36, fontWeight: 800, marginTop: 6 }}>{puestoGanador.compra?.comprador_nombre}</div>
        </>
      ) : (
        <div style={{ fontSize: 24, color: '#fca5a5', marginTop: 10, maxWidth: 820 }}>
          Ese puesto no estaba pagado. {config.regla_sorteo}
        </div>
      )}

      <div style={{ fontSize: 18, color: '#9aa0cc', marginTop: 40 }}>
        Responsable del sorteo: {nombreResponsable || '—'}
        <br />
        {formatoFecha(sorteo?.created_at)}
      </div>
    </div>
  )
})

export default ResultadoSorteoLienzo
