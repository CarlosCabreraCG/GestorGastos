import { useMemo } from 'react'
import { diasDelMes, nombreMes, toDateStr } from '../utils/dates'

const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

// Calendario mensual. El color de fondo de cada día se vuelve más oscuro/intenso
// cuanto más se gastó ese día (comparado contra el día de mayor gasto del mes).
export default function CalendarView({ pagos, anio, mesIndex0, onCambiarMes, fechaSeleccionada, onSeleccionarFecha }) {
  const hoy = toDateStr(new Date())
  const periodo = `${anio}-${String(mesIndex0 + 1).padStart(2, '0')}`

  const totalesPorDia = useMemo(() => {
    const mapa = {}
    for (const p of pagos) {
      if (!p.fecha.startsWith(periodo)) continue
      mapa[p.fecha] = (mapa[p.fecha] || 0) + Number(p.monto || 0)
    }
    return mapa
  }, [pagos, periodo])

  const maxMonto = Math.max(1, ...Object.values(totalesPorDia))

  const celdas = useMemo(() => {
    const primerDiaSemana = new Date(anio, mesIndex0, 1).getDay()
    const totalDias = diasDelMes(anio, mesIndex0)
    const arr = []
    for (let i = 0; i < primerDiaSemana; i++) arr.push(null)
    for (let d = 1; d <= totalDias; d++) arr.push(d)
    return arr
  }, [anio, mesIndex0])

  const colorParaMonto = (monto) => {
    if (!monto) return null
    const intensidad = 0.18 + 0.72 * (monto / maxMonto) // entre 0.18 y 0.9
    return `rgba(99, 102, 241, ${intensidad.toFixed(2)})`
  }

  return (
    <div>
      <div className="cal-header">
        <div className="cal-title">{nombreMes(periodo)}</div>
        <div className="cal-nav">
          <button onClick={() => onCambiarMes(-1)}>‹</button>
          <button onClick={() => onCambiarMes(1)}>›</button>
        </div>
      </div>

      <div className="cal-grid">
        {DOW.map((d) => (
          <div key={d} className="cal-dow">{d}</div>
        ))}
        {celdas.map((d, idx) => {
          if (d === null) return <div key={idx} className="cal-day empty" />
          const fechaStr = `${anio}-${String(mesIndex0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
          const monto = totalesPorDia[fechaStr] || 0
          const bg = colorParaMonto(monto)
          const clases = ['cal-day']
          if (fechaStr === fechaSeleccionada) clases.push('selected')
          if (fechaStr === hoy) clases.push('today')
          return (
            <div
              key={fechaStr}
              className={clases.join(' ')}
              style={bg ? { background: bg } : undefined}
              onClick={() => onSeleccionarFecha(fechaStr)}
            >
              <span className="num">{d}</span>
              {monto > 0 && <span className="monto-mini">S/ {monto.toFixed(0)}</span>}
            </div>
          )
        })}
      </div>

      <div className="cal-legend">
        <span className="swatch" style={{ background: 'rgba(99,102,241,0.18)' }} />
        <span>menos gasto</span>
        <span className="swatch" style={{ background: 'rgba(99,102,241,0.9)' }} />
        <span>más gasto</span>
      </div>
    </div>
  )
}
