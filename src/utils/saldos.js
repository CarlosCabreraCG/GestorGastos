import { estadoRevisionDe } from './constants.js'

// Movimientos de dinero entre la empresa y el trabajador (los registra un admin):
// - adelanto:   la empresa le entrega dinero ANTES de los gastos (fondo por rendir).
// - reembolso:  la empresa le paga lo que gastó de su bolsillo (cuando no alcanzó o no hubo adelanto).
// - devolucion: el trabajador devuelve a la empresa lo que le sobró del adelanto.
export const TIPOS_MOVIMIENTO = [
  { value: 'adelanto', label: 'Adelanto (empresa → trabajador)', corto: 'Adelanto', signo: 1 },
  { value: 'reembolso', label: 'Reembolso (empresa → trabajador)', corto: 'Reembolso', signo: 1 },
  { value: 'devolucion', label: 'Devolución (trabajador → empresa)', corto: 'Devolución', signo: -1 },
]

export function labelMovimiento(value, corto = false) {
  const t = TIPOS_MOVIMIENTO.find((x) => x.value === value)
  return t ? (corto ? t.corto : t.label) : value
}

// Calcula el estado de cuenta de un trabajador.
//   saldo = adelantos + reembolsos − devoluciones − gastos aprobados
//   saldo > 0  → el trabajador tiene dinero de la empresa (por rendir o devolver)
//   saldo < 0  → la empresa le debe reembolsar |saldo|
//   saldo = 0  → cuentas en cero
// Los gastos "por revisar" u "observados" aún no cuentan, se informan aparte.
// Los gastos "rechazados" nunca cuentan.
export function calcularSaldo(gastos, movimientos) {
  const r = { adelantos: 0, reembolsos: 0, devoluciones: 0, gastosAprobados: 0, gastosEnRevision: 0, gastosRechazados: 0 }
  for (const g of gastos) {
    const m = Number(g.monto || 0)
    const estado = estadoRevisionDe(g)
    if (estado === 'aprobado') r.gastosAprobados += m
    else if (estado === 'rechazado') r.gastosRechazados += m
    else r.gastosEnRevision += m
  }
  for (const mov of movimientos) {
    const m = Number(mov.monto || 0)
    if (mov.tipo === 'adelanto') r.adelantos += m
    else if (mov.tipo === 'reembolso') r.reembolsos += m
    else if (mov.tipo === 'devolucion') r.devoluciones += m
  }
  r.saldo = redondear(r.adelantos + r.reembolsos - r.devoluciones - r.gastosAprobados)
  r.saldoSiSeApruebaTodo = redondear(r.saldo - r.gastosEnRevision)
  return r
}

function redondear(n) {
  return Math.round(n * 100) / 100 || 0 // evita -0
}

export function estadoSaldo(saldo) {
  if (saldo > 0) return { clave: 'a_devolver', label: 'Por rendir / devolver', monto: saldo }
  if (saldo < 0) return { clave: 'por_reembolsar', label: 'Por reembolsar', monto: -saldo }
  return { clave: 'al_dia', label: 'Al día', monto: 0 }
}
