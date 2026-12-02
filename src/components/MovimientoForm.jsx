import { useState } from 'react'
import { TIPOS_MOVIMIENTO } from '../utils/saldos'
import { formatMonto, todayStr } from '../utils/dates'
import { esUrlValida } from '../utils/comprobantes'

// Registro de adelanto / reembolso / devolución para un trabajador (solo admin).
export default function MovimientoForm({ trabajador, tipoInicial, montoSugerido, onGuardar, onCerrar }) {
  const [tipo, setTipo] = useState(tipoInicial || 'adelanto')
  const [monto, setMonto] = useState(montoSugerido ? String(montoSugerido) : '')
  const [fecha, setFecha] = useState(todayStr())
  const [nota, setNota] = useState('')
  const [comprobanteUrl, setComprobanteUrl] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const montoNum = Number(monto)
    if (!montoNum || montoNum <= 0) return setError('Ingresa un monto mayor a 0.')
    if (!fecha) return setError('Selecciona una fecha.')
    if (comprobanteUrl.trim() && !esUrlValida(comprobanteUrl.trim())) return setError('El enlace no es válido.')
    setGuardando(true)
    try {
      await onGuardar({ tipo, monto: montoNum, fecha, nota: nota.trim(), comprobanteUrl: comprobanteUrl.trim() })
    } catch (err) {
      setError(err.message || 'No se pudo guardar.')
      setGuardando(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h2>Registrar movimiento — {trabajador.nombre || trabajador.email}</h2>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={onSubmit}>
          <div className="field">
            <label>Tipo</label>
            <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
              {TIPOS_MOVIMIENTO.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <small className="hint">
              {tipo === 'adelanto' && 'Dinero que la empresa entrega antes de los gastos (fondo por rendir).'}
              {tipo === 'reembolso' && 'Pago al trabajador por gastos que cubrió con su dinero.'}
              {tipo === 'devolucion' && 'Dinero que el trabajador devuelve porque le sobró del adelanto.'}
              {montoSugerido > 0 && ` Monto sugerido según el saldo: ${formatMonto(montoSugerido)}.`}
            </small>
          </div>
          <div className="form-row-2">
            <div className="field">
              <label>Monto (S/)</label>
              <input type="number" step="0.01" min="0" value={monto} onChange={(e) => setMonto(e.target.value)} />
            </div>
            <div className="field">
              <label>Fecha</label>
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label>Nota (opcional)</label>
            <input type="text" placeholder="Ej: Viáticos viaje a Cusco, transferencia BCP" value={nota} onChange={(e) => setNota(e.target.value)} />
          </div>
          <div className="field">
            <label>Enlace al voucher / constancia (opcional)</label>
            <input type="url" placeholder="https://..." value={comprobanteUrl} onChange={(e) => setComprobanteUrl(e.target.value)} />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn" onClick={onCerrar}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={guardando}>{guardando ? 'Guardando...' : 'Guardar'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
