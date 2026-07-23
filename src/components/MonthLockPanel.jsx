import { useCierrePeriodo } from '../hooks/usePeriodos'
import { nombreMes } from '../utils/dates'
import InfoTip from './InfoTip'

export default function MonthLockPanel({ periodo, esAdmin }) {
  const { editable, cerrarPeriodo, reabrirPeriodo, esMesActual } = useCierrePeriodo(periodo)

  if (!esAdmin) {
    return (
      !editable && (
        <div className="locked-banner">
          🔒 {nombreMes(periodo)} está cerrado para edición. Si necesitas corregir algo, pide a un administrador que reabra el mes.
        </div>
      )
    )
  }

  return (
    <div className="locked-banner" style={editable ? { background: 'rgba(34,197,94,0.08)', borderColor: 'rgba(34,197,94,0.3)', color: '#4ade80' } : undefined}>
      <span style={{ flex: 1 }}>
        {editable
          ? `${nombreMes(periodo)} está abierto: los usuarios pueden registrar y editar pagos.`
          : `${nombreMes(periodo)} está cerrado: los usuarios NO pueden editar sus pagos de este mes.`}
      </span>
      <InfoTip>
        Al finalizar la revisión de pagos de un mes, los usuarios normales dejan de poder crear, editar o eliminar
        pagos de ese mes. Esto evita irregularidades una vez que ya revisaste los gastos. Solo un administrador
        puede reabrir el mes si hace falta corregir algo.
      </InfoTip>
      {editable ? (
        <button className="btn btn-primary" onClick={cerrarPeriodo}>
          Finalizar revisión de pagos
        </button>
      ) : (
        <button className="btn" onClick={reabrirPeriodo}>
          Reabrir mes para edición
        </button>
      )}
    </div>
  )
}
