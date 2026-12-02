// Categorías de gasto (qué se compró / pagó).
export const TIPOS_PAGO = [
  { value: 'transporte_taxi', label: 'Transporte local (taxi, movilidad)' },
  { value: 'transporte_interprovincial', label: 'Transporte interprovincial' },
  { value: 'combustible', label: 'Combustible' },
  { value: 'peajes_estacionamiento', label: 'Peajes / estacionamiento' },
  { value: 'alimentacion', label: 'Alimentación (desayuno/almuerzo/cena/lonchera)' },
  { value: 'hospedaje', label: 'Hospedaje' },
  { value: 'recojo_encomienda', label: 'Recojo de encomienda' },
  { value: 'envio_encomienda', label: 'Envío de encomienda' },
  { value: 'materiales', label: 'Materiales / útiles / herramientas' },
  { value: 'telefonia_internet', label: 'Telefonía / internet' },
  { value: 'gastos_varios', label: 'Gastos varios (especificar en notas)' },
]

export function labelTipo(value) {
  return TIPOS_PAGO.find((t) => t.value === value)?.label || value
}

// Paleta para gráficos (colores estables por tipo)
export const COLORES_TIPO = {
  transporte_taxi: '#f59e0b',
  transporte_interprovincial: '#ef4444',
  combustible: '#f97316',
  peajes_estacionamiento: '#eab308',
  alimentacion: '#22c55e',
  hospedaje: '#a855f7',
  recojo_encomienda: '#3b82f6',
  envio_encomienda: '#06b6d4',
  materiales: '#ec4899',
  telefonia_internet: '#14b8a6',
  gastos_varios: '#64748b',
}

// Tipo de comprobante de pago que respalda el gasto.
// - factura: emitida a nombre de la empresa (RUC de la empresa). Requiere RUC del emisor.
// - boleta: boleta de venta (no siempre permite crédito fiscal).
// - ticket: ticket de máquina registradora / ticket electrónico.
// - recibo_honorarios: recibo por honorarios de una persona natural.
// - sin_comprobante: no se pudo obtener comprobante (ej. taxi informal). Requiere motivo.
export const TIPOS_COMPROBANTE = [
  { value: 'factura', label: 'Factura (con RUC)', corto: 'Factura', pideRuc: true, rucObligatorio: true },
  { value: 'boleta', label: 'Boleta de venta', corto: 'Boleta', pideRuc: true, rucObligatorio: false },
  { value: 'ticket', label: 'Ticket', corto: 'Ticket', pideRuc: true, rucObligatorio: false },
  { value: 'recibo_honorarios', label: 'Recibo por honorarios', corto: 'RxH', pideRuc: true, rucObligatorio: true },
  { value: 'sin_comprobante', label: 'Sin comprobante', corto: 'Sin comprobante', pideRuc: false, rucObligatorio: false },
]

export function infoComprobante(value) {
  return TIPOS_COMPROBANTE.find((t) => t.value === value) || null
}

export function labelComprobante(value, corto = false) {
  const info = infoComprobante(value)
  if (!info) return 'Sin clasificar'
  return corto ? info.corto : info.label
}

// Estado de revisión de un gasto por parte de un administrador.
export const ESTADOS_REVISION = [
  { value: 'pendiente', label: 'Por revisar' },
  { value: 'aprobado', label: 'Aprobado' },
  { value: 'observado', label: 'Observado' },
  { value: 'rechazado', label: 'Rechazado' },
]

export function labelEstadoRevision(value) {
  return ESTADOS_REVISION.find((e) => e.value === value)?.label || 'Por revisar'
}

// Los gastos antiguos (antes de existir la revisión) no tienen estado: se tratan como "pendiente".
export function estadoRevisionDe(pago) {
  return pago.estadoRevision || 'pendiente'
}

// Número/serie del comprobante. Los pagos antiguos guardaban esto en "factura".
export function serieNumeroDe(pago) {
  return pago.serieNumero || pago.factura || ''
}
