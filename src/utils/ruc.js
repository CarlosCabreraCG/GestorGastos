// Validación de RUC peruano (SUNAT): 11 dígitos, prefijo válido y dígito verificador.
const PREFIJOS_VALIDOS = ['10', '15', '16', '17', '20']
const PESOS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]

export function limpiarRuc(valor) {
  return String(valor || '').replace(/\D/g, '')
}

export function validarRuc(valor) {
  const ruc = limpiarRuc(valor)
  if (ruc.length !== 11) return { valido: false, motivo: 'El RUC debe tener 11 dígitos.' }
  if (!PREFIJOS_VALIDOS.includes(ruc.slice(0, 2))) {
    return { valido: false, motivo: 'El RUC debe empezar con 10, 15, 16, 17 o 20.' }
  }
  const suma = PESOS.reduce((acc, peso, i) => acc + peso * Number(ruc[i]), 0)
  let digito = 11 - (suma % 11)
  if (digito === 10) digito = 0
  if (digito === 11) digito = 1
  if (digito !== Number(ruc[10])) {
    return { valido: false, motivo: 'El RUC no es válido (dígito verificador incorrecto). Revísalo.' }
  }
  return { valido: true, motivo: '' }
}
