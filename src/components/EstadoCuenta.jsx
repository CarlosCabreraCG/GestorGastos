import { useMemo, useState } from 'react'
import { calcularSaldo, estadoSaldo, labelMovimiento } from '../utils/saldos'
import { estadoRevisionDe, labelComprobante, labelEstadoRevision, labelTipo } from '../utils/constants'
import { formatFechaLegible, formatMonto, nombreMes } from '../utils/dates'

// Estado de cuenta de un trabajador: resumen de saldo + historial de gastos y
// movimientos (adelantos, reembolsos, devoluciones).
export default function EstadoCuenta({ gastos, movimientos, onEliminarMovimiento }) {
  const [periodo, setPeriodo] = useState('') // '' = todo el historial

  const periodos = useMemo(() => {
    const set = new Set([...gastos.map((g) => g.periodo), ...movimientos.map((m) => m.periodo)])
    return [...set].filter(Boolean).sort().reverse()
  }, [gastos, movimientos])

  // Saldo acumulado: todo el historial, o hasta el cierre del mes elegido.
  const gastosHasta = periodo ? gastos.filter((g) => g.periodo <= periodo) : gastos
  const movsHasta = periodo ? movimientos.filter((m) => m.periodo <= periodo) : movimientos
  const acumulado = calcularSaldo(gastosHasta, movsHasta)
  const delMes = periodo
    ? calcularSaldo(gastos.filter((g) => g.periodo === periodo), movimientos.filter((m) => m.periodo === periodo))
    : null
  const estado = estadoSaldo(acumulado.saldo)

  const historial = useMemo(() => {
    const filas = [
      ...gastos.map((g) => ({ clase: 'gasto', id: g.id, fecha: g.fecha, periodo: g.periodo, data: g })),
      ...movimientos.map((m) => ({ clase: 'mov', id: m.id, fecha: m.fecha, periodo: m.periodo, data: m })),
    ]
    return filas
      .filter((f) => !periodo || f.periodo === periodo)
      .sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0))
  }, [gastos, movimientos, periodo])

  const r = delMes || acumulado

  return (
    <div>
      <div className="panel-header">
        <h2>Estado de cuenta</h2>
        <select className="select-mes" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
          <option value="">Todo el historial</option>
          {periodos.map((p) => (
            <option key={p} value={p}>{nombreMes(p)}</option>
          ))}
        </select>
      </div>

      <div className={`saldo-banner ${estado.clave}`}>
        <div>
          <div className="label">
            Saldo {periodo ? `al cierre de ${nombreMes(periodo)}` : 'actual'}
          </div>
          <div className="value">{formatMonto(Math.abs(acumulado.saldo))}</div>
        </div>
        <div className="explicacion">
          {estado.clave === 'a_devolver' && 'El trabajador tiene dinero de la empresa: debe rendirlo con gastos o devolverlo.'}
          {estado.clave === 'por_reembolsar' && 'La empresa debe reembolsar este monto al trabajador.'}
          {estado.clave === 'al_dia' && 'Cuentas en cero: no hay nada pendiente.'}
          {acumulado.gastosEnRevision > 0 && (
            <div className="hint">
              Hay {formatMonto(acumulado.gastosEnRevision)} en gastos por revisar u observados que aún no cuentan.
              Si se aprueban, el saldo quedaría en {formatMonto(Math.abs(acumulado.saldoSiSeApruebaTodo))}{' '}
              {acumulado.saldoSiSeApruebaTodo > 0 ? '(por devolver)' : acumulado.saldoSiSeApruebaTodo < 0 ? '(por reembolsar)' : ''}.
            </div>
          )}
        </div>
      </div>

      <div className="kpi-row">
        <Kpi label={`Adelantos${periodo ? ' del mes' : ''}`} valor={r.adelantos} />
        <Kpi label={`Gastos aprobados${periodo ? ' del mes' : ''}`} valor={r.gastosAprobados} />
        <Kpi label="En revisión" valor={r.gastosEnRevision} />
        <Kpi label="Reembolsos recibidos" valor={r.reembolsos} />
        <Kpi label="Devoluciones hechas" valor={r.devoluciones} />
        {r.gastosRechazados > 0 && <Kpi label="Rechazados (no cuentan)" valor={r.gastosRechazados} />}
      </div>

      {historial.length === 0 ? (
        <div className="empty-state">No hay movimientos{periodo ? ` en ${nombreMes(periodo)}` : ''}.</div>
      ) : (
        <div className="tabla-scroll">
          <table className="tabla-usuarios">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Concepto</th>
                <th>Detalle</th>
                <th className="num">Empresa → trabajador</th>
                <th className="num">Rendido / devuelto</th>
                {onEliminarMovimiento && <th></th>}
              </tr>
            </thead>
            <tbody>
              {historial.map((f) => {
                if (f.clase === 'gasto') {
                  const g = f.data
                  const est = estadoRevisionDe(g)
                  return (
                    <tr key={'g' + f.id} className={est === 'rechazado' ? 'fila-tachada' : ''}>
                      <td>{formatFechaLegible(g.fecha)}</td>
                      <td>Gasto · {labelTipo(g.tipo)}</td>
                      <td>
                        <span className={`badge-rev ${est}`}>{labelEstadoRevision(est)}</span>{' '}
                        <span className="sub-celda">{labelComprobante(g.tipoComprobante, true)}</span>
                        {g.comprobanteUrl && (
                          <> · <a href={g.comprobanteUrl} target="_blank" rel="noreferrer">📎</a></>
                        )}
                      </td>
                      <td className="num"></td>
                      <td className="num">{formatMonto(g.monto)}</td>
                      {onEliminarMovimiento && <td></td>}
                    </tr>
                  )
                }
                const m = f.data
                const entrada = m.tipo !== 'devolucion'
                return (
                  <tr key={'m' + f.id} className="fila-movimiento">
                    <td>{formatFechaLegible(m.fecha)}</td>
                    <td><strong>{labelMovimiento(m.tipo, true)}</strong></td>
                    <td>
                      <span className="sub-celda">{m.nota}</span>
                      {m.comprobanteUrl && (
                        <> <a href={m.comprobanteUrl} target="_blank" rel="noreferrer">📎 voucher</a></>
                      )}
                    </td>
                    <td className="num">{entrada ? formatMonto(m.monto) : ''}</td>
                    <td className="num">{entrada ? '' : formatMonto(m.monto)}</td>
                    {onEliminarMovimiento && (
                      <td>
                        <button className="btn btn-small btn-danger" onClick={() => onEliminarMovimiento(m)}>Eliminar</button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Kpi({ label, valor }) {
  return (
    <div className="kpi-card kpi-small">
      <div className="label">{label}</div>
      <div className="value">{formatMonto(valor)}</div>
    </div>
  )
}
