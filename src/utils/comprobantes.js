import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { storage } from '../firebase'

const MAX_LADO = 1800 // px: suficiente para leer un comprobante, sin pesar demasiado
const CALIDAD_JPEG = 0.82
export const TAMANO_MAXIMO_BYTES = 10 * 1024 * 1024 // 10 MB

export function subidaDisponible() {
  return Boolean(storage)
}

export function esUrlValida(texto) {
  try {
    const u = new URL(texto)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

// Reduce la foto (las de celular suelen pesar 3–8 MB) a un JPEG razonable.
// Si no es una imagen (ej. PDF) o algo falla, se devuelve el archivo original.
export async function comprimirImagen(archivo) {
  if (!archivo.type.startsWith('image/') || archivo.type === 'image/gif') return archivo
  try {
    const bitmap = await createImageBitmap(archivo)
    const escala = Math.min(1, MAX_LADO / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * escala)
    canvas.height = Math.round(bitmap.height * escala)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', CALIDAD_JPEG))
    if (!blob || blob.size >= archivo.size) return archivo
    return new File([blob], archivo.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return archivo
  }
}

function slug(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

// Sube el comprobante y devuelve { url, path }. La ruta queda ordenada por
// empresa / mes / trabajador, y el nombre del archivo incluye fecha, tipo,
// RUC y número de comprobante para que el contador lo identifique al descargar.
export async function subirComprobante(archivo, { empresaId, usuarioId, fecha, tipoComprobante, rucEmisor, serieNumero, monto }) {
  if (!storage) throw new Error('La subida de archivos no está habilitada. Pega un enlace al comprobante.')
  if (archivo.size > TAMANO_MAXIMO_BYTES) throw new Error('El archivo pesa más de 10 MB.')

  const final = await comprimirImagen(archivo)
  const extension = (final.name.match(/\.(\w+)$/)?.[1] || 'jpg').toLowerCase()
  const partes = [
    fecha,
    slug(tipoComprobante),
    slug(rucEmisor) || 'sin-ruc',
    slug(serieNumero) || 'sin-numero',
    `S${Number(monto || 0).toFixed(2)}`,
    Date.now().toString(36),
  ]
  const path = `comprobantes/${empresaId}/${fecha.slice(0, 7)}/${usuarioId}/${partes.join('_')}.${extension}`
  const storageRef = ref(storage, path)
  await uploadBytes(storageRef, final, { contentType: final.type || 'application/octet-stream' })
  const url = await getDownloadURL(storageRef)
  return { url, path }
}
