// Genera un CSV pensado para abrirse en Excel configurado en español
// (separador ";" y BOM UTF-8 para que respete tildes y ñ).
function escapar(valor) {
  if (valor === null || valor === undefined) return ''
  const texto = String(valor)
  if (/[";\n\r]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`
  return texto
}

export function generarCsv(columnas, filas) {
  const encabezado = columnas.map((c) => escapar(c.titulo)).join(';')
  const cuerpo = filas.map((f) => columnas.map((c) => escapar(c.valor(f))).join(';'))
  return '﻿' + [encabezado, ...cuerpo].join('\r\n')
}

export function descargarArchivo(nombre, contenido, tipo = 'text/csv;charset=utf-8') {
  const blob = new Blob([contenido], { type: tipo })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Montos con coma decimal (Excel en español) y sin separador de miles.
export function montoCsv(n) {
  return Number(n || 0).toFixed(2).replace('.', ',')
}
