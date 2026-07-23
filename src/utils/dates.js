// Todas las fechas de pagos se guardan como string "YYYY-MM-DD" para poder
// comparar/filtrar/ordenar fácilmente sin líos de zona horaria.

export function todayStr() {
  const d = new Date()
  return toDateStr(d)
}

export function toDateStr(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// "YYYY-MM-DD" -> "YYYY-MM"
export function periodoDe(fechaStr) {
  return fechaStr.slice(0, 7)
}

export function periodoActual() {
  return todayStr().slice(0, 7)
}

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

export function nombreMes(periodo) {
  const [y, m] = periodo.split('-').map(Number)
  return `${MESES[m - 1]} ${y}`
}

export function diasDelMes(anio, mesIndex0) {
  return new Date(anio, mesIndex0 + 1, 0).getDate()
}

export function formatMonto(monto) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(monto || 0)
}

export function formatFechaLegible(fechaStr) {
  const [y, m, d] = fechaStr.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}
