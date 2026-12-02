import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validarRuc, limpiarRuc } from '../src/utils/ruc.js'

test('RUC válidos', () => {
  for (const ruc of ['20100047218', '20131312955', '10000000014']) {
    assert.equal(validarRuc(ruc).valido, true, ruc)
  }
})

test('RUC con dígito verificador incorrecto', () => {
  assert.equal(validarRuc('20100047219').valido, false)
})

test('RUC con longitud o prefijo inválido', () => {
  assert.equal(validarRuc('2010004721').valido, false)
  assert.equal(validarRuc('30100047218').valido, false)
})

test('limpiarRuc quita todo lo que no es dígito', () => {
  assert.equal(limpiarRuc(' 20-100 047 218 '), '20100047218')
})
