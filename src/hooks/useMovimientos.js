import { useEffect, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { periodoDe } from '../utils/dates'
import { useAuth } from '../context/AuthContext'

// Movimientos de dinero empresa ↔ trabajador (adelantos, reembolsos, devoluciones).
// Colección "movimientos": { empresaId, usuarioId, tipo, monto, fecha, periodo,
// nota, comprobanteUrl, registradoPor, creadoEn }
export function useMovimientos(usuarioId = null) {
  const { empresaId } = useAuth()
  const [movimientos, setMovimientos] = useState([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!empresaId) return
    const filtros = [where('empresaId', '==', empresaId)]
    if (usuarioId) filtros.push(where('usuarioId', '==', usuarioId))
    const unsub = onSnapshot(
      query(collection(db, 'movimientos'), ...filtros),
      (snap) => {
        const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        lista.sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
        setMovimientos(lista)
        setCargando(false)
      },
      (err) => {
        console.error(err)
        setCargando(false)
      }
    )
    return unsub
  }, [empresaId, usuarioId])

  return { movimientos, cargando }
}

export async function crearMovimiento({ empresaId, usuarioId, tipo, monto, fecha, nota, comprobanteUrl, registradoPor }) {
  await addDoc(collection(db, 'movimientos'), {
    empresaId,
    usuarioId,
    tipo,
    monto: Number(monto),
    fecha,
    periodo: periodoDe(fecha),
    nota: nota || '',
    comprobanteUrl: comprobanteUrl || '',
    registradoPor,
    creadoEn: new Date().toISOString(),
  })
}

export async function eliminarMovimiento(id) {
  await deleteDoc(doc(db, 'movimientos', id))
}
