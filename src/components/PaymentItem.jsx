import { formatFechaLegible, formatMonto } from '../utils/dates'
import { estadoRevisionDe, labelComprobante, labelEstadoRevision, labelTipo, serieNumeroDe } from '../utils/constants'

export default function PaymentItem({ pago, puedeEditar, onEditar, onEliminar, mostrarUsuario, nombreUsuario }) {
  const estado = estadoRevisionDe(pago)
  const serie = serieNumeroDe(pago)
  return (
    <div className="pago-item">
      <div className="info">
        <div className="tipo">{labelTipo(pago.tipo)}</div>
        <div className="meta">
          {formatFechaLegible(pago.fecha)}
          {mostrarUsuario && nombreUsuario ? ` · ${nombreUsuario}` : ''}
        </div>
        <div className="comprobante-linea">
          <span className={`badge-comp ${pago.tipoComprobante || 'sin_clasificar'}`}>
            {labelComprobante(pago.tipoComprobante, true)}
          </span>
          {pago.rucEmisor && <span>RUC {pago.rucEmisor}</span>}
          {serie && <span>{serie}</span>}
          {pago.razonSocialEmisor && <span>{pago.razonSocialEmisor}</span>}
          {pago.comprobanteUrl && (
            <a href={pago.comprobanteUrl} target="_blank" rel="noreferrer">📎 ver</a>
          )}
        </div>
        {pago.motivoSinComprobante && <div className="notas">Sin comprobante: {pago.motivoSinComprobante}</div>}
        {pago.notas && <div className="notas">"{pago.notas}"</div>}
        {pago.comentarioRevision && estado !== 'aprobado' && (
          <div className={`comentario-revision ${estado}`}>Admin: {pago.comentarioRevision}</div>
        )}
      </div>
      <div className="acciones">
        <div className="monto">{formatMonto(pago.monto)}</div>
        <span className={`badge-rev ${estado}`}>{labelEstadoRevision(estado)}</span>
        {puedeEditar && (
          <div className="acciones-botones">
            <button onClick={() => onEditar(pago)}>Editar</button>
            <button onClick={() => onEliminar(pago)}>Eliminar</button>
          </div>
        )}
      </div>
    </div>
  )
}
