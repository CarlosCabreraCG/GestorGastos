import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calcularSaldo, estadoSaldo } from '../src/utils/saldos.js'

const g = (monto, estadoRevision) => ({ monto, estadoRevision })
const m = (tipo, monto) => ({ tipo, monto })

test('adelanto que alcanza: el trabajador debe devolver lo que sobró', () => {
  const r = calcularSaldo([g(70, 'aprobado')], [m('adelanto', 100)])
  assert.equal(r.saldo, 30)
  assert.equal(estadoSaldo(r.saldo).clave, 'a_devolver')
})

test('adelanto que no alcanza: la empresa debe reembolsar', () => {
  const r = calcularSaldo([g(130, 'aprobado')], [m('adelanto', 100)])
  assert.equal(r.saldo, -30)
  assert.equal(estadoSaldo(r.saldo).clave, 'por_reembolsar')
})

test('gasto sin adelanto (acuerdo previo) y luego reembolso: queda al día', () => {
  assert.equal(calcularSaldo([g(50, 'aprobado')], []).saldo, -50)
  const r = calcularSaldo([g(50, 'aprobado')], [m('reembolso', 50)])
  assert.equal(r.saldo, 0)
  assert.equal(estadoSaldo(r.saldo).clave, 'al_dia')
})

test('devolución del sobrante deja al día', () => {
  assert.equal(calcularSaldo([g(70, 'aprobado')], [m('adelanto', 100), m('devolucion', 30)]).saldo, 0)
})

test('pendientes, observados y gastos antiguos sin estado no cuentan; rechazados nunca', () => {
  const r = calcularSaldo(
    [g(10, 'pendiente'), g(20, 'observado'), { monto: 5 }, g(40, 'rechazado'), g(15.5, 'aprobado')],
    [m('adelanto', 100)]
  )
  assert.equal(r.gastosEnRevision, 35)
  assert.equal(r.gastosRechazados, 40)
  assert.equal(r.saldo, 84.5)
  assert.equal(r.saldoSiSeApruebaTodo, 49.5)
})

test('redondeo a céntimos', () => {
  assert.equal(calcularSaldo([g(0.1, 'aprobado'), g(0.2, 'aprobado')], [m('adelanto', 0.3)]).saldo, 0)
})
