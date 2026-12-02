import { useEffect, useState } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase'
import { periodoDe } from '../utils/dates'
import { useAuth } from '../context/AuthContext'
// Escucha en tiempo real TODOS los pagos de la empresa. Como es un MVP para
// una sola empresa con volumen chico, se filtra por usuario/fecha en el
// cliente (más simple que armar índices compuestos en Firestore).
export function useEmpresaPagos() {
  const { empresaId } = useAuth()
  const [pagos, setPagos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!empresaId) return
    const q = query(
      collection(db, 'pagos'),
      where('empresaId', '==', empresaId)
    )
    const unsub = onSnapshot(
      q,
      (snap) => {
        const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        lista.sort((a, b) => (a.fecha < b.fecha ? 1 : -1)) // más reciente primero
        setPagos(lista)
        setCargando(false)
      },
      (err) => {
        console.error(err)
        setError(err)
        setCargando(false)
      }
    )
    return unsub
  }, [empresaId])

  return { pagos, cargando, error }
}

// Crea un pago y descuenta automáticamente del "capital" (adelanto) del
// usuario si es que tenía. Lo que no cubre el capital pasa a "pendiente"
// (monto que la empresa le debe devolver al usuario).
// OJO: no se puede llamar a useAuth() aquí (no es un componente/hook), por eso
// el empresaId se recibe como parámetro.
export async function crearPago({ empresaId, usuarioId, fecha, tipo, monto, factura, notas }) {
  if (!empresaId) throw new Error('Falta empresaId para registrar el pago.')
  const montoNum = Number(monto)
  const pagoRef = doc(collection(db, 'pagos'))
  const usuarioRef = doc(db, 'usuarios', usuarioId)

  await runTransaction(db, async (tx) => {
    const usuarioSnap = await tx.get(usuarioRef)
    const usuarioData = usuarioSnap.data() || {}
    const capitalActual = Number(usuarioData.capital || 0)
    const pendienteActual = Number(usuarioData.pendiente || 0)

    const usadoDeCapital = Math.min(capitalActual, montoNum)
    const resto = montoNum - usadoDeCapital

    tx.set(pagoRef, {
      empresaId: empresaId,
      usuarioId,
      fecha,
      periodo: periodoDe(fecha),
      tipo,
      monto: montoNum,
      factura: factura || '',
      notas: notas || '',
      creadoEn: new Date().toISOString(),
    })

    tx.update(usuarioRef, {
      capital: capitalActual - usadoDeCapital,
      pendiente: pendienteActual + resto,
    })
  })
}

// Edita un pago existente. OJO: para simplificar el MVP, editar un pago NO
// vuelve a recalcular el capital/pendiente automáticamente (eso se ajusta
// manualmente por el admin en la tabla de usuarios si hace falta).
export async function actualizarPago(pagoId, cambios) {
  const cambiosFinal = { ...cambios }
  if (cambiosFinal.fecha) cambiosFinal.periodo = periodoDe(cambiosFinal.fecha)
  if (cambiosFinal.monto != null) cambiosFinal.monto = Number(cambiosFinal.monto)
  await updateDoc(doc(db, 'pagos', pagoId), cambiosFinal)
}

export async function eliminarPago(pagoId) {
  await deleteDoc(doc(db, 'pagos', pagoId))
}
