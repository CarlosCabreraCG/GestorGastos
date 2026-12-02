import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useUsuariosEmpresa } from '../hooks/useUsuarios'
import {
  cerrarMesActual,
  desbloqueoVigente,
  desbloqueosActivos,
  desbloquearTemporalmente,
  esPeriodoEditable,
  reabrirMesActual,
  revocarDesbloqueo,
} from '../hooks/usePeriodos'
import { nombreMes, periodoActual } from '../utils/dates'
import InfoTip from './InfoTip'

const DURACIONES = [
  { horas: 2, label: '2 horas' },
  { horas: 24, label: '1 día' },
  { horas: 48, label: '2 días' },
  { horas: 72, label: '3 días' },
  { horas: 168, label: '1 semana' },
]

export function formatHasta(iso) {
  return new Date(iso).toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function MonthLockPanel({ periodo, esAdmin, mapaPeriodos }) {
  const { usuario } = useAuth()
  const info = mapaPeriodos?.[periodo]
  const editable = esPeriodoEditable(periodo, mapaPeriodos, usuario.id)
  const desbloqueo = desbloqueoVigente(info, usuario.id)

  if (esAdmin) return <PanelAdmin periodo={periodo} info={info} />

  if (periodo > periodoActual()) return null
  if (desbloqueo) {
    return (
      <div className="locked-banner abierto">
        🔓 {nombreMes(periodo)} está desbloqueado temporalmente hasta el {formatHasta(desbloqueo.hasta)}.
        Registra o corrige tus gastos antes de esa hora.
      </div>
    )
  }
  if (!editable) {
    return (
      <div className="locked-banner">
        🔒 {nombreMes(periodo)} está cerrado. Solo se registran gastos del mes en curso. Si olvidaste algo,
        pide a un administrador que desbloquee el mes temporalmente.
      </div>
    )
  }
  return null
}

function PanelAdmin({ periodo, info }) {
  const { usuario, empresaId } = useAuth()
  const { usuarios } = useUsuariosEmpresa()
  const [horas, setHoras] = useState(24)
  const [destino, setDestino] = useState('') // '' = todos
  const [ocupado, setOcupado] = useState(false)

  const esActual = periodo === periodoActual()
  const esFuturo = periodo > periodoActual()
  const activos = desbloqueosActivos(info)
  const nombreDe = (id) => {
    const u = usuarios.find((x) => x.id === id)
    return u ? u.nombre || u.email : 'usuario eliminado'
  }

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

  if (esFuturo) return null

  const cerradoBase = esActual ? Boolean(info?.cerrado) : true
  const textoEstado = esActual
    ? cerradoBase
      ? `${nombreMes(periodo)} (mes en curso) fue cerrado anticipadamente.`
      : `${nombreMes(periodo)} es el mes en curso: está abierto para todos.`
    : `${nombreMes(periodo)} está bloqueado (mes pasado).`

  return (
    <div className={`locked-banner admin ${cerradoBase && activos.length === 0 ? '' : 'abierto'}`}>
      <div className="lock-row">
        <span style={{ flex: 1 }}>
          {cerradoBase ? '🔒' : '🔓'} {textoEstado}
        </span>
        <InfoTip>
          Solo el mes en curso está abierto para registrar gastos. Los meses pasados se bloquean solos.
          Puedes desbloquear un mes temporalmente (para todos o para un trabajador) y se volverá a bloquear
          automáticamente al vencer el plazo. También puedes cerrar el mes en curso antes de tiempo cuando
          termines de revisarlo.
        </InfoTip>
        {esActual &&
          (cerradoBase ? (
            <button className="btn" disabled={ocupado} onClick={() => ejecutar(() => reabrirMesActual(empresaId, periodo))}>
              Reabrir mes en curso
            </button>
          ) : (
            <button className="btn btn-primary" disabled={ocupado} onClick={() => ejecutar(() => cerrarMesActual(empresaId, periodo))}>
              Finalizar revisión (cerrar mes)
            </button>
          ))}
      </div>

      {cerradoBase && (
        <div className="lock-row">
          <span>Desbloquear temporalmente para</span>
          <select value={destino} onChange={(e) => setDestino(e.target.value)}>
            <option value="">todos los trabajadores</option>
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>{u.nombre || u.email}</option>
            ))}
          </select>
          <span>durante</span>
          <select value={horas} onChange={(e) => setHoras(Number(e.target.value))}>
            {DURACIONES.map((d) => (
              <option key={d.horas} value={d.horas}>{d.label}</option>
            ))}
          </select>
          <button
            className="btn btn-primary"
            disabled={ocupado}
            onClick={() =>
              ejecutar(() =>
                desbloquearTemporalmente(empresaId, periodo, { usuarioId: destino || null, horas, adminId: usuario.id })
              )
            }
          >
            Desbloquear
          </button>
        </div>
      )}

      {activos.length > 0 && (
        <ul className="lista-desbloqueos">
          {activos.map((d) => (
            <li key={d.usuarioId || 'todos'}>
              🔓 {d.usuarioId ? nombreDe(d.usuarioId) : 'Todos los trabajadores'} — hasta el {formatHasta(d.hasta)}
              <button className="btn btn-small" disabled={ocupado} onClick={() => ejecutar(() => revocarDesbloqueo(empresaId, periodo, d.usuarioId))}>
                Revocar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
