import { useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { crearMovimiento, eliminarMovimiento } from '../hooks/useMovimientos'
import { calcularSaldo, estadoSaldo, labelMovimiento } from '../utils/saldos'
import { formatMonto } from '../utils/dates'
import { descargarArchivo, generarCsv, montoCsv } from '../utils/csv'
import EstadoCuenta from './EstadoCuenta'
import MovimientoForm from './MovimientoForm'

// Vista del administrador: saldo de cada trabajador y registro de adelantos,
// reembolsos y devoluciones.
export default function PersonalView({ usuarios, pagos, movimientos }) {
  const { usuario: admin, empresaId } = useAuth()
  const [seleccionadoId, setSeleccionadoId] = useState(null)
  const [formulario, setFormulario] = useState(null) // { trabajador, tipo, montoSugerido }

  const filas = useMemo(() => {
    return usuarios
      .map((u) => {
        const gastos = pagos.filter((p) => p.usuarioId === u.id)
        const movs = movimientos.filter((m) => m.usuarioId === u.id)
        return { usuario: u, gastos, movs, resumen: calcularSaldo(gastos, movs) }
      })
      .sort((a, b) => (a.usuario.nombre || a.usuario.email).localeCompare(b.usuario.nombre || b.usuario.email))
  }, [usuarios, pagos, movimientos])

  const totales = useMemo(() => {
    let porReembolsar = 0
    let porDevolver = 0
    let enRevision = 0
    filas.forEach((f) => {
      if (f.resumen.saldo < 0) porReembolsar += -f.resumen.saldo
      if (f.resumen.saldo > 0) porDevolver += f.resumen.saldo
      enRevision += f.resumen.gastosEnRevision
    })
    return { porReembolsar, porDevolver, enRevision }
  }, [filas])

  const seleccionado = filas.find((f) => f.usuario.id === seleccionadoId)

  const abrirFormulario = (fila, tipo) => {
    const saldo = fila.resumen.saldo
    let montoSugerido = 0
    if (tipo === 'reembolso' && saldo < 0) montoSugerido = -saldo
    if (tipo === 'devolucion' && saldo > 0) montoSugerido = saldo
    setFormulario({ trabajador: fila.usuario, tipo, montoSugerido })
  }

  const guardarMovimiento = async (datos) => {
    await crearMovimiento({ empresaId, usuarioId: formulario.trabajador.id, registradoPor: admin.id, ...datos })
    setFormulario(null)
  }

  const onEliminarMovimiento = async (m) => {
    if (!confirm(`¿Eliminar este ${labelMovimiento(m.tipo, true).toLowerCase()} de ${formatMonto(m.monto)}?`)) return
    await eliminarMovimiento(m.id)
  }

  const exportarSaldos = () => {
    const columnas = [
      { titulo: 'Trabajador', valor: (f) => f.usuario.nombre || '' },
      { titulo: 'Correo', valor: (f) => f.usuario.email },
      { titulo: 'Adelantos', valor: (f) => montoCsv(f.resumen.adelantos) },
      { titulo: 'Gastos aprobados', valor: (f) => montoCsv(f.resumen.gastosAprobados) },
      { titulo: 'Gastos en revisión', valor: (f) => montoCsv(f.resumen.gastosEnRevision) },
      { titulo: 'Reembolsos', valor: (f) => montoCsv(f.resumen.reembolsos) },
      { titulo: 'Devoluciones', valor: (f) => montoCsv(f.resumen.devoluciones) },
      { titulo: 'Saldo (+ devolver / − reembolsar)', valor: (f) => montoCsv(f.resumen.saldo) },
      { titulo: 'Estado', valor: (f) => estadoSaldo(f.resumen.saldo).label },
    ]
    descargarArchivo(`saldos_trabajadores_${new Date().toISOString().slice(0, 10)}.csv`, generarCsv(columnas, filas))
  }

  return (
    <div>
      <div className="panel">
        <div className="panel-header">
          <h2>Saldos del personal</h2>
          <button className="btn" onClick={exportarSaldos}>⬇ Exportar CSV</button>
        </div>

        <div className="kpi-row">
          <div className="kpi-card">
            <div className="label">La empresa debe reembolsar</div>
            <div className="value">{formatMonto(totales.porReembolsar)}</div>
          </div>
          <div className="kpi-card">
            <div className="label">Trabajadores deben rendir / devolver</div>
            <div className="value">{formatMonto(totales.porDevolver)}</div>
          </div>
          <div className="kpi-card">
            <div className="label">Gastos por revisar</div>
            <div className="value">{formatMonto(totales.enRevision)}</div>
          </div>
        </div>

        <div className="tabla-scroll">
          <table className="tabla-usuarios">
            <thead>
              <tr>
                <th>Trabajador</th>
                <th className="num">Adelantos</th>
                <th className="num">Gastos aprobados</th>
                <th className="num">En revisión</th>
                <th>Saldo</th>
                <th>Registrar</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => {
                const est = estadoSaldo(f.resumen.saldo)
                return (
                  <tr key={f.usuario.id} className={seleccionadoId === f.usuario.id ? 'fila-activa' : ''}>
                    <td>
                      <button className="link-btn" onClick={() => setSeleccionadoId(seleccionadoId === f.usuario.id ? null : f.usuario.id)}>
                        {f.usuario.nombre || f.usuario.email}
                      </button>
                      <div className="sub-celda">
                        {f.usuario.rol === 'admin' ? 'Admin · ' : ''}
                        {f.usuario.email}
                        {f.usuario.activo === false ? ' · inactivo' : ''}
                      </div>
                    </td>
                    <td className="num">{formatMonto(f.resumen.adelantos)}</td>
                    <td className="num">{formatMonto(f.resumen.gastosAprobados)}</td>
                    <td className="num">{formatMonto(f.resumen.gastosEnRevision)}</td>
                    <td>
                      <span className={`badge ${est.clave}`}>
                        {est.label}{est.monto > 0 && ` · ${formatMonto(est.monto)}`}
                      </span>
                    </td>
                    <td>
                      <div className="acciones-tabla">
                        <button className="btn btn-small" onClick={() => abrirFormulario(f, 'adelanto')}>Adelanto</button>
                        <button className={`btn btn-small ${f.resumen.saldo < 0 ? 'btn-ok' : ''}`} onClick={() => abrirFormulario(f, 'reembolso')}>Reembolso</button>
                        <button className={`btn btn-small ${f.resumen.saldo > 0 ? 'btn-ok' : ''}`} onClick={() => abrirFormulario(f, 'devolucion')}>Devolución</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="hint" style={{ marginTop: 12 }}>
          Saldo = adelantos + reembolsos − devoluciones − gastos aprobados. Los gastos por revisar no cuentan hasta que
          los apruebes en la pestaña Revisión. Haz clic en un nombre para ver su estado de cuenta.
        </p>
      </div>

      {seleccionado && (
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>{seleccionado.usuario.nombre || seleccionado.usuario.email}</h3>
          <EstadoCuenta
            gastos={seleccionado.gastos}
            movimientos={seleccionado.movs}
            onEliminarMovimiento={onEliminarMovimiento}
          />
        </div>
      )}

      {formulario && (
        <MovimientoForm
          trabajador={formulario.trabajador}
          tipoInicial={formulario.tipo}
          montoSugerido={formulario.montoSugerido}
          onGuardar={guardarMovimiento}
          onCerrar={() => setFormulario(null)}
        />
      )}
    </div>
  )
}
