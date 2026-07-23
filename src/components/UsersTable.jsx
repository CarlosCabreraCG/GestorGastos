import { useState } from 'react'
import { actualizarCapital, estadoDeUsuario, marcarComoPagado } from '../hooks/useUsuarios'
import { formatMonto } from '../utils/dates'

const LABEL_ESTADO = {
  pagado: 'Pagado',
  por_pagar: 'Por pagar',
  con_capital: 'Con capital',
}

export default function UsersTable({ usuarios, esAdmin }) {
  const [editandoId, setEditandoId] = useState(null)
  const [valorCapital, setValorCapital] = useState('')
  const [guardando, setGuardando] = useState(false)

  const iniciarEdicion = (u) => {
    setEditandoId(u.id)
    setValorCapital(String(u.capital || 0))
  }

  const guardarCapital = async (u) => {
    setGuardando(true)
    try {
      await actualizarCapital(u.id, valorCapital)
      setEditandoId(null)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Usuarios de la empresa</h2>
      </div>
      <table className="tabla-usuarios">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Correo</th>
            <th>Estado</th>
            {esAdmin && <th>Capital (adelanto)</th>}
            {esAdmin && <th>Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {usuarios.map((u) => {
            const { estado, monto } = estadoDeUsuario(u)
            return (
              <tr key={u.id}>
                <td>{u.nombre || '—'}</td>
                <td>{u.email}</td>
                <td>
                  <span className={`badge ${estado}`}>
                    {LABEL_ESTADO[estado]}
                    {estado !== 'pagado' && ` · ${formatMonto(monto)}`}
                  </span>
                </td>
                {esAdmin && (
                  <td>
                    {editandoId === u.id ? (
                      <div className="capital-edit">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={valorCapital}
                          onChange={(e) => setValorCapital(e.target.value)}
                        />
                        <button className="btn btn-primary" disabled={guardando} onClick={() => guardarCapital(u)}>
                          OK
                        </button>
                        <button className="btn" onClick={() => setEditandoId(null)}>×</button>
                      </div>
                    ) : (
                      <button className="btn" onClick={() => iniciarEdicion(u)}>
                        {formatMonto(u.capital || 0)} · editar
                      </button>
                    )}
                  </td>
                )}
                {esAdmin && (
                  <td>
                    {estado === 'por_pagar' && (
                      <button className="btn btn-primary" onClick={() => marcarComoPagado(u.id)}>
                        Marcar como pagado
                      </button>
                    )}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      {!esAdmin && (
        <p style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 14 }}>
          Solo un administrador puede editar el capital de un usuario o marcar sus pagos pendientes como pagados.
        </p>
      )}
    </div>
  )
}
