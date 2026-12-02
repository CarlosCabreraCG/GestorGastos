import { useState } from 'react'
import { infoComprobante, serieNumeroDe, TIPOS_COMPROBANTE, TIPOS_PAGO } from '../utils/constants'
import { todayStr } from '../utils/dates'
import { limpiarRuc, validarRuc } from '../utils/ruc'
import { esUrlValida, subidaDisponible, subirComprobante, TAMANO_MAXIMO_BYTES } from '../utils/comprobantes'

// Formulario de alta/edición de un gasto.
// - validarFecha(fecha) => '' si la fecha se puede usar, o un mensaje de error.
// - contextoSubida: { empresaId, usuarioId } para guardar la foto del comprobante.
// - carpetaDriveUrl: (opcional) carpeta compartida de la empresa donde subir comprobantes.
export default function PaymentForm({
  pagoInicial,
  fechaPorDefecto,
  onGuardar,
  onCerrar,
  validarFecha,
  contextoSubida,
  carpetaDriveUrl,
}) {
  const esEdicion = Boolean(pagoInicial)
  const [fecha, setFecha] = useState(pagoInicial?.fecha || fechaPorDefecto || todayStr())
  const [tipo, setTipo] = useState(pagoInicial?.tipo || TIPOS_PAGO[0].value)
  const [monto, setMonto] = useState(pagoInicial?.monto ?? '')
  const [notas, setNotas] = useState(pagoInicial?.notas || '')

  const [tipoComprobante, setTipoComprobante] = useState(pagoInicial?.tipoComprobante || 'factura')
  const [rucEmisor, setRucEmisor] = useState(pagoInicial?.rucEmisor || '')
  const [razonSocialEmisor, setRazonSocialEmisor] = useState(pagoInicial?.razonSocialEmisor || '')
  const [serieNumero, setSerieNumero] = useState(pagoInicial ? serieNumeroDe(pagoInicial) : '')
  const [motivoSinComprobante, setMotivoSinComprobante] = useState(pagoInicial?.motivoSinComprobante || '')

  const puedeSubir = subidaDisponible()
  const [modoAdjunto, setModoAdjunto] = useState(puedeSubir && !pagoInicial?.comprobanteUrl ? 'foto' : 'enlace')
  const [archivo, setArchivo] = useState(null)
  const [comprobanteUrl, setComprobanteUrl] = useState(pagoInicial?.comprobanteUrl || '')
  const [comprobantePath, setComprobantePath] = useState(pagoInicial?.comprobantePath || '')

  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [estadoGuardado, setEstadoGuardado] = useState('')

  const infoTipo = infoComprobante(tipoComprobante)
  const sinComprobante = tipoComprobante === 'sin_comprobante'
  const esGastosVarios = tipo === 'gastos_varios'
  const rucLimpio = limpiarRuc(rucEmisor)
  const validacionRuc = rucLimpio ? validarRuc(rucLimpio) : null

  const onArchivo = (e) => {
    const f = e.target.files?.[0] || null
    setError('')
    if (f && f.size > TAMANO_MAXIMO_BYTES) {
      setError('El archivo pesa más de 10 MB. Toma la foto con menor resolución o súbelo a Drive y pega el enlace.')
      e.target.value = ''
      return
    }
    setArchivo(f)
  }

  const quitarAdjuntoActual = () => {
    setComprobanteUrl('')
    setComprobantePath('')
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const montoNum = Number(monto)
    if (!fecha) return setError('Selecciona una fecha.')
    const errorFecha = validarFecha ? validarFecha(fecha) : ''
    if (errorFecha) return setError(errorFecha)
    if (!montoNum || montoNum <= 0) return setError('Ingresa un monto válido mayor a 0.')
    if (esGastosVarios && !notas.trim()) {
      return setError('Para "Gastos varios" debes especificar el detalle en las notas.')
    }

    if (sinComprobante) {
      if (!motivoSinComprobante.trim()) {
        return setError('Explica por qué no hay comprobante (ej. "taxi informal, no emite boleta").')
      }
    } else {
      if (infoTipo?.rucObligatorio && !rucLimpio) return setError(`Para ${infoTipo.corto.toLowerCase()} el RUC del emisor es obligatorio.`)
      if (rucLimpio && !validacionRuc.valido) return setError(validacionRuc.motivo)
      if (tipoComprobante === 'factura' && !serieNumero.trim()) {
        return setError('Ingresa la serie y número de la factura (ej. F001-000123).')
      }
      const tieneAdjunto = archivo || comprobanteUrl.trim()
      if (!tieneAdjunto) {
        return setError('Adjunta la foto del comprobante o pega el enlace donde la subiste.')
      }
      if (!archivo && !esUrlValida(comprobanteUrl.trim())) {
        return setError('El enlace del comprobante no es válido (debe empezar con https://).')
      }
    }

    setGuardando(true)
    try {
      let url = sinComprobante ? '' : comprobanteUrl.trim()
      let path = sinComprobante ? '' : comprobantePath
      if (!sinComprobante && archivo) {
        setEstadoGuardado('Subiendo foto del comprobante...')
        const subido = await subirComprobante(archivo, {
          ...contextoSubida,
          fecha,
          tipoComprobante,
          rucEmisor: rucLimpio,
          serieNumero: serieNumero.trim(),
          monto: montoNum,
        })
        url = subido.url
        path = subido.path
      }
      setEstadoGuardado('Guardando...')
      await onGuardar({
        fecha,
        tipo,
        monto: montoNum,
        notas: notas.trim(),
        tipoComprobante,
        rucEmisor: sinComprobante ? '' : rucLimpio,
        razonSocialEmisor: sinComprobante ? '' : razonSocialEmisor.trim(),
        serieNumero: sinComprobante ? '' : serieNumero.trim().toUpperCase(),
        comprobanteUrl: url,
        comprobantePath: path,
        motivoSinComprobante: sinComprobante ? motivoSinComprobante.trim() : '',
      })
    } catch (err) {
      console.error(err)
      setError(err.message || 'No se pudo guardar el pago.')
    } finally {
      setGuardando(false)
      setEstadoGuardado('')
    }
  }

  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <h2>{esEdicion ? 'Editar gasto' : 'Nuevo gasto'}</h2>
        {esEdicion && pagoInicial.estadoRevision && pagoInicial.estadoRevision !== 'pendiente' && (
          <div className="info-msg">Al guardar los cambios, el gasto volverá a quedar "por revisar".</div>
        )}

        {error && <div className="error-msg">{error}</div>}

        <form onSubmit={onSubmit}>
          <div className="form-row-2">
            <div className="field">
              <label>Fecha del gasto</label>
              <input type="date" value={fecha} max={todayStr()} onChange={(e) => setFecha(e.target.value)} />
            </div>
            <div className="field">
              <label>Monto (S/)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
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

          <fieldset className="fieldset">
            <legend>Comprobante</legend>
            <div className="chip-group">
              {TIPOS_COMPROBANTE.map((t) => (
                <button
                  type="button"
                  key={t.value}
                  className={`chip ${tipoComprobante === t.value ? 'active' : ''}`}
                  onClick={() => setTipoComprobante(t.value)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {sinComprobante ? (
              <div className="field">
                <label>¿Por qué no hay comprobante? (obligatorio)</label>
                <input
                  type="text"
                  placeholder='Ej: "Taxi informal, no emite boleta"'
                  value={motivoSinComprobante}
                  onChange={(e) => setMotivoSinComprobante(e.target.value)}
                />
              </div>
            ) : (
              <>
                <div className="form-row-2">
                  <div className="field">
                    <label>RUC del emisor {infoTipo?.rucObligatorio ? '(obligatorio)' : '(si figura)'}</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={11}
                      placeholder="20XXXXXXXXX"
                      value={rucEmisor}
                      onChange={(e) => setRucEmisor(limpiarRuc(e.target.value))}
                    />
                    {validacionRuc && (
                      <small className={validacionRuc.valido ? 'hint-ok' : 'hint-error'}>
                        {validacionRuc.valido ? '✓ RUC válido' : validacionRuc.motivo}
                      </small>
                    )}
                  </div>
                  <div className="field">
                    <label>Serie y número {tipoComprobante === 'factura' ? '(obligatorio)' : '(opcional)'}</label>
                    <input
                      type="text"
                      placeholder={tipoComprobante === 'boleta' ? 'B001-000123' : 'F001-000123'}
                      value={serieNumero}
                      onChange={(e) => setSerieNumero(e.target.value)}
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Razón social / nombre del emisor (opcional)</label>
                  <input
                    type="text"
                    placeholder="Ej: Transportes El Rápido S.A.C."
                    value={razonSocialEmisor}
                    onChange={(e) => setRazonSocialEmisor(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Foto o archivo del comprobante (obligatorio)</label>
                  {comprobanteUrl && !archivo ? (
                    <div className="adjunto-actual">
                      <a href={comprobanteUrl} target="_blank" rel="noreferrer">📎 Ver comprobante adjunto</a>
                      <button type="button" className="btn btn-small" onClick={quitarAdjuntoActual}>Cambiar</button>
                    </div>
                  ) : (
                    <>
                      {puedeSubir && (
                        <div className="filtros" style={{ marginBottom: 8 }}>
                          <button type="button" className={modoAdjunto === 'foto' ? 'active' : ''} onClick={() => setModoAdjunto('foto')}>
                            Tomar / subir foto
                          </button>
                          <button type="button" className={modoAdjunto === 'enlace' ? 'active' : ''} onClick={() => setModoAdjunto('enlace')}>
                            Pegar enlace (Drive)
                          </button>
                        </div>
                      )}
                      {modoAdjunto === 'foto' && puedeSubir ? (
                        <>
                          <input type="file" accept="image/*,application/pdf" capture="environment" onChange={onArchivo} />
                          {archivo && <small className="hint-ok">✓ {archivo.name} — se subirá al guardar</small>}
                        </>
                      ) : (
                        <>
                          <input
                            type="url"
                            placeholder="https://drive.google.com/..."
                            value={comprobanteUrl}
                            onChange={(e) => setComprobanteUrl(e.target.value)}
                          />
                          <small className="hint">
                            Sube la foto a la carpeta de la empresa y pega aquí el enlace para compartir.
                            {carpetaDriveUrl && (
                              <> <a href={carpetaDriveUrl} target="_blank" rel="noreferrer">Abrir carpeta de comprobantes</a></>
                            )}
                          </small>
                        </>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </fieldset>

          <div className="field">
            <label>
              Notas / detalle {esGastosVarios && <span style={{ color: 'var(--warning)' }}>(obligatorio para "gastos varios")</span>}
            </label>
            <textarea
              rows={2}
              placeholder="Ej: Visita a cliente en Arequipa. Acordado con Juan (gerencia)."
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            {estadoGuardado && <span className="hint" style={{ marginRight: 'auto' }}>{estadoGuardado}</span>}
            <button type="button" className="btn" onClick={onCerrar} disabled={guardando}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={guardando}>
              {guardando ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
