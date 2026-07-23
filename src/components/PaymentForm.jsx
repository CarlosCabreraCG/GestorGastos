import { useState } from 'react'
import { TIPOS_PAGO } from '../utils/constants'
import { todayStr } from '../utils/dates'

export default function PaymentForm({ pagoInicial, fechaPorDefecto, onGuardar, onCerrar }) {
  const esEdicion = Boolean(pagoInicial)
  const [fecha, setFecha] = useState(pagoInicial?.fecha || fechaPorDefecto || todayStr())
  const [tipo, setTipo] = useState(pagoInicial?.tipo || TIPOS_PAGO[0].value)
  const [monto, setMonto] = useState(pagoInicial?.monto ?? '')
  const [factura, setFactura] = useState(pagoInicial?.factura || '')
  const [notas, setNotas] = useState(pagoInicial?.notas || '')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const esGastosVarios = tipo === 'gastos_varios'

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const montoNum = Number(monto)
    if (!fecha) return setError('Selecciona una fecha.')
    if (!montoNum || montoNum <= 0) return setError('Ingresa un monto válido mayor a 0.')
    if (esGastosVarios && !notas.trim()) {
      return setError('Para "Gastos varios" debes especificar el detalle en las notas.')
    }
    setGuardando(true)
    try {
      await onGuardar({ fecha, tipo, monto: montoNum, factura: factura.trim(), notas: notas.trim() })
    } catch (err) {
      setError(err.message || 'No se pudo guardar el pago.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h2>{esEdicion ? 'Editar pago' : 'Nuevo pago'}</h2>

        {error && <div className="error-msg">{error}</div>}

        <form onSubmit={onSubmit}>
          <div className="form-row-2">
            <div className="field">
              <label>Fecha</label>
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </div>
            <div className="field">
              <label>Monto (S/)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label>Tipo de gasto</label>
            <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
              {TIPOS_PAGO.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Factura / boleta (opcional — número, link o referencia)</label>
            <input
              type="text"
              placeholder="Ej: F001-000123"
              value={factura}
              onChange={(e) => setFactura(e.target.value)}
            />
          </div>

          <div className="field">
            <label>
              Notas / observación {esGastosVarios && <span style={{ color: 'var(--warning)' }}>(obligatorio para "gastos varios")</span>}
            </label>
            <textarea
              rows={3}
              placeholder="Detalle adicional del gasto..."
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onCerrar}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={guardando}>
              {guardando ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
