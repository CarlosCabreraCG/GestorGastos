import { formatFechaLegible, formatMonto } from '../utils/dates'
import { labelTipo } from '../utils/constants'

export default function PaymentItem({ pago, puedeEditar, onEditar, onEliminar, mostrarUsuario, nombreUsuario }) {
  return (
    <div className="pago-item">
      <div className="info">
        <div className="tipo">{labelTipo(pago.tipo)}</div>
        <div className="meta">
          {formatFechaLegible(pago.fecha)}
          {mostrarUsuario && nombreUsuario ? ` · ${nombreUsuario}` : ''}
        </div>
        {pago.notas && <div className="notas">"{pago.notas}"</div>}
        {pago.factura && <div className="factura">📎 {pago.factura}</div>}
      </div>
      <div className="acciones">
        <div className="monto">{formatMonto(pago.monto)}</div>
        {puedeEditar && (
          <>
            <button onClick={() => onEditar(pago)}>Editar</button>
            <button onClick={() => onEliminar(pago)}>Eliminar</button>
          </>
        )}
      </div>
    </div>
  )
}
