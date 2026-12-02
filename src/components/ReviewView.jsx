import { useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { aprobarVarios, revisarPago } from '../hooks/usePayments'
import {
  ESTADOS_REVISION,
  estadoRevisionDe,
  labelComprobante,
  labelEstadoRevision,
  labelTipo,
  serieNumeroDe,
  TIPOS_COMPROBANTE,
  TIPOS_PAGO,
} from '../utils/constants'
import { formatFechaLegible, formatMonto, nombreMes, periodoActual } from '../utils/dates'
import { descargarArchivo, generarCsv, montoCsv } from '../utils/csv'
import MonthLockPanel from './MonthLockPanel'

// Vista del administrador para revisar los gastos del mes de todos los
// trabajadores y exportar el detalle (con enlaces a comprobantes) al contador.
export default function ReviewView({ pagos, usuarios, mapaPeriodos }) {
  const { usuario, empresa } = useAuth()
  const [periodo, setPeriodo] = useState(periodoActual())
  const [filtroUsuario, setFiltroUsuario] = useState('')
  const [filtroComprobante, setFiltroComprobante] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const usuariosPorId = useMemo(() => Object.fromEntries(usuarios.map((u) => [u.id, u])), [usuarios])
  const nombreDe = (id) => usuariosPorId[id]?.nombre || usuariosPorId[id]?.email || 'Desconocido'

  const periodosDisponibles = useMemo(() => {
    const set = new Set(pagos.map((p) => p.periodo))
    set.add(periodoActual())
    return [...set].sort().reverse()
  }, [pagos])

  const delMes = useMemo(() => pagos.filter((p) => p.periodo === periodo), [pagos, periodo])

  const filtrados = useMemo(() => {
    return delMes
      .filter((p) => !filtroUsuario || p.usuarioId === filtroUsuario)
      .filter((p) => !filtroComprobante || (p.tipoComprobante || 'sin_clasificar') === filtroComprobante)
      .filter((p) => !filtroEstado || estadoRevisionDe(p) === filtroEstado)
      .filter((p) => !filtroTipo || p.tipo === filtroTipo)
      .sort((a, b) => (a.fecha === b.fecha ? nombreDe(a.usuarioId).localeCompare(nombreDe(b.usuarioId)) : a.fecha < b.fecha ? -1 : 1))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delMes, filtroUsuario, filtroComprobante, filtroEstado, filtroTipo, usuariosPorId])

  const resumen = useMemo(() => {
    const porEstado = {}
    const porComprobante = {}
    let total = 0
    filtrados.forEach((p) => {
      const m = Number(p.monto || 0)
      total += m
      const e = estadoRevisionDe(p)
      porEstado[e] = (porEstado[e] || 0) + m
      const c = p.tipoComprobante || 'sin_clasificar'
      porComprobante[c] = (porComprobante[c] || 0) + m
    })
    return { total, porEstado, porComprobante }
  }, [filtrados])

  const pendientesConComprobante = filtrados.filter(
    (p) => estadoRevisionDe(p) === 'pendiente' && p.tipoComprobante && p.tipoComprobante !== 'sin_comprobante' && p.comprobanteUrl
  )

  const ejecutar = async (fn) => {
    setOcupado(true)
    try {
      await fn()
    } catch (e) {
      alert('No se pudo completar la acción: ' + (e.message || e))
    } finally {
      setOcupado(false)
    }
  }

  const aprobar = (p) => ejecutar(() => revisarPago(p.id, { estado: 'aprobado', comentario: '', adminId: usuario.id }))
  const conComentario = (p, estado) => {
    const texto = prompt(
      estado === 'observado'
        ? 'Indica qué debe corregir el trabajador (ej. "la foto no se lee", "falta RUC"):'
        : 'Motivo del rechazo (el gasto no se reembolsará):',
      p.comentarioRevision || ''
    )
    if (texto === null) return
    if (!texto.trim()) return alert('Escribe un comentario para el trabajador.')
    ejecutar(() => revisarPago(p.id, { estado, comentario: texto.trim(), adminId: usuario.id }))
  }
  const volverAPendiente = (p) => ejecutar(() => revisarPago(p.id, { estado: 'pendiente', comentario: '', adminId: usuario.id }))

  const aprobarTodos = () => {
    if (!confirm(`¿Aprobar ${pendientesConComprobante.length} gasto(s) por revisar que tienen comprobante adjunto?`)) return
    ejecutar(() => aprobarVarios(pendientesConComprobante.map((p) => p.id), usuario.id))
  }

  const exportarCsv = () => {
    const columnas = [
      { titulo: 'Fecha', valor: (p) => p.fecha },
      { titulo: 'Trabajador', valor: (p) => nombreDe(p.usuarioId) },
      { titulo: 'Correo', valor: (p) => usuariosPorId[p.usuarioId]?.email || '' },
      { titulo: 'Tipo de gasto', valor: (p) => labelTipo(p.tipo) },
      { titulo: 'Comprobante', valor: (p) => labelComprobante(p.tipoComprobante) },
      { titulo: 'RUC emisor', valor: (p) => p.rucEmisor || '' },
      { titulo: 'Razón social emisor', valor: (p) => p.razonSocialEmisor || '' },
      { titulo: 'Serie-Número', valor: (p) => serieNumeroDe(p) },
      { titulo: 'Monto (S/)', valor: (p) => montoCsv(p.monto) },
      { titulo: 'Estado', valor: (p) => labelEstadoRevision(estadoRevisionDe(p)) },
      { titulo: 'Comentario revisión', valor: (p) => p.comentarioRevision || '' },
      { titulo: 'Motivo sin comprobante', valor: (p) => p.motivoSinComprobante || '' },
      { titulo: 'Notas', valor: (p) => p.notas || '' },
      { titulo: 'Enlace comprobante', valor: (p) => p.comprobanteUrl || '' },
    ]
    const csv = generarCsv(columnas, filtrados)
    const nombreEmpresa = (empresa?.nombre || 'empresa').replace(/[^\w-]+/g, '_')
    descargarArchivo(`gastos_${nombreEmpresa}_${periodo}.csv`, csv)
  }

  return (
    <div>
      <MonthLockPanel periodo={periodo} esAdmin mapaPeriodos={mapaPeriodos} />

      <div className="panel">
        <div className="panel-header">
          <h2>Revisión de gastos — {nombreMes(periodo)}</h2>
          <div className="header-acciones">
            <select className="select-mes" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
              {periodosDisponibles.map((p) => (
                <option key={p} value={p}>{nombreMes(p)}</option>
              ))}
            </select>
            <button className="btn" onClick={exportarCsv} disabled={filtrados.length === 0}>
              ⬇ Exportar CSV (contador)
            </button>
          </div>
        </div>

        <div className="filtros-bar">
          <select value={filtroUsuario} onChange={(e) => setFiltroUsuario(e.target.value)}>
            <option value="">Todos los trabajadores</option>
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>{u.nombre || u.email}</option>
            ))}
          </select>
          <select value={filtroComprobante} onChange={(e) => setFiltroComprobante(e.target.value)}>
            <option value="">Todos los comprobantes</option>
            {TIPOS_COMPROBANTE.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
            <option value="sin_clasificar">Sin clasificar (registros antiguos)</option>
          </select>
          <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
            <option value="">Todos los estados</option>
            {ESTADOS_REVISION.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
            <option value="">Todos los tipos de gasto</option>
            {TIPOS_PAGO.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>

        <div className="kpi-row">
          <div className="kpi-card">
            <div className="label">Total ({filtrados.length} gastos)</div>
            <div className="value">{formatMonto(resumen.total)}</div>
          </div>
          {ESTADOS_REVISION.filter((e) => resumen.porEstado[e.value]).map((e) => (
            <div className="kpi-card" key={e.value}>
              <div className="label">{e.label}</div>
              <div className="value">{formatMonto(resumen.porEstado[e.value])}</div>
            </div>
          ))}
        </div>

        {Object.keys(resumen.porComprobante).length > 0 && (
          <div className="resumen-comprobantes">
            {Object.entries(resumen.porComprobante).map(([tipo, monto]) => (
              <span key={tipo} className={`badge-comp ${tipo}`}>
                {labelComprobante(tipo === 'sin_clasificar' ? null : tipo, true)}: {formatMonto(monto)}
              </span>
            ))}
          </div>
        )}

        {pendientesConComprobante.length > 0 && (
          <div style={{ margin: '12px 0' }}>
            <button className="btn btn-primary" disabled={ocupado} onClick={aprobarTodos}>
              ✓ Aprobar {pendientesConComprobante.length} por revisar con comprobante
            </button>
          </div>
        )}

        {filtrados.length === 0 ? (
          <div className="empty-state">No hay gastos con estos filtros en {nombreMes(periodo)}.</div>
        ) : (
          <div className="tabla-scroll">
            <table className="tabla-usuarios tabla-revision">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Trabajador</th>
                  <th>Gasto</th>
                  <th>Comprobante</th>
                  <th className="num">Monto</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((p) => {
                  const estado = estadoRevisionDe(p)
                  return (
                    <tr key={p.id}>
                      <td>{formatFechaLegible(p.fecha)}</td>
                      <td>{nombreDe(p.usuarioId)}</td>
                      <td>
                        {labelTipo(p.tipo)}
                        {p.notas && <div className="sub-celda">{p.notas}</div>}
                      </td>
                      <td>
                        <span className={`badge-comp ${p.tipoComprobante || 'sin_clasificar'}`}>
                          {labelComprobante(p.tipoComprobante, true)}
                        </span>
                        <div className="sub-celda">
                          {[p.rucEmisor && `RUC ${p.rucEmisor}`, serieNumeroDe(p), p.razonSocialEmisor].filter(Boolean).join(' · ')}
                          {p.motivoSinComprobante && `Motivo: ${p.motivoSinComprobante}`}
                        </div>
                        {p.comprobanteUrl ? (
                          <a href={p.comprobanteUrl} target="_blank" rel="noreferrer">📎 Ver comprobante</a>
                        ) : (
                          p.tipoComprobante !== 'sin_comprobante' && <span className="hint-error">Sin archivo adjunto</span>
                        )}
                      </td>
                      <td className="num">{formatMonto(p.monto)}</td>
                      <td>
                        <span className={`badge-rev ${estado}`}>{labelEstadoRevision(estado)}</span>
                        {p.comentarioRevision && <div className="sub-celda">{p.comentarioRevision}</div>}
                      </td>
                      <td>
                        <div className="acciones-tabla">
                          {estado !== 'aprobado' && (
                            <button className="btn btn-small btn-ok" disabled={ocupado} onClick={() => aprobar(p)}>Aprobar</button>
                          )}
                          {estado !== 'observado' && (
                            <button className="btn btn-small" disabled={ocupado} onClick={() => conComentario(p, 'observado')}>Observar</button>
                          )}
                          {estado !== 'rechazado' && (
                            <button className="btn btn-small btn-danger" disabled={ocupado} onClick={() => conComentario(p, 'rechazado')}>Rechazar</button>
                          )}
                          {estado !== 'pendiente' && (
                            <button className="btn btn-small" disabled={ocupado} onClick={() => volverAPendiente(p)}>Deshacer</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="hint" style={{ marginTop: 12 }}>
          Observado: el trabajador debe corregir el gasto (al editarlo vuelve a "por revisar"). Rechazado: no se reconoce
          ni se reembolsa. El CSV respeta los filtros aplicados y abre directamente en Excel.
        </p>
      </div>
    </div>
  )
}
