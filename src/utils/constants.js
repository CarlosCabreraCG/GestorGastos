export const TIPOS_PAGO = [
  { value: 'transporte_taxi', label: 'Transporte en taxi' },
  { value: 'recojo_encomienda', label: 'Recojo de encomienda' },
  { value: 'envio_encomienda', label: 'Envío de encomienda' },
  { value: 'alimentacion', label: 'Alimentación (desayuno/almuerzo/cena/lonchera)' },
  { value: 'hospedaje', label: 'Hospedaje' },
  { value: 'transporte_interprovincial', label: 'Transporte interprovincial' },
  { value: 'gastos_varios', label: 'Gastos varios (especificar en notas)' },
]

export function labelTipo(value) {
  return TIPOS_PAGO.find((t) => t.value === value)?.label || value
}

// Paleta para gráficos (colores estables por tipo)
export const COLORES_TIPO = {
  transporte_taxi: '#f59e0b',
  recojo_encomienda: '#3b82f6',
  envio_encomienda: '#06b6d4',
  alimentacion: '#22c55e',
  hospedaje: '#a855f7',
  transporte_interprovincial: '#ef4444',
  gastos_varios: '#64748b',
}
