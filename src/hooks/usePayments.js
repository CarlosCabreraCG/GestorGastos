import { useEffect, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../firebase'
import { periodoDe } from '../utils/dates'
import { useAuth } from '../context/AuthContext'

// Escucha en tiempo real los pagos/gastos de la empresa. Si se pasa usuarioId,
// solo los de ese trabajador (un usuario común no necesita descargar los de
// todos). Ambos filtros son de igualdad, así que no requieren índice compuesto.
export function useEmpresaPagos(usuarioId = null) {
  const { empresaId } = useAuth()
  const [pagos, setPagos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!empresaId) return
    const filtros = [where('empresaId', '==', empresaId)]
    if (usuarioId) filtros.push(where('usuarioId', '==', usuarioId))
    const q = query(collection(db, 'pagos'), ...filtros)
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
  }, [empresaId, usuarioId])

  return { pagos, cargando, error }
}

// Normaliza los campos que vienen del formulario de gasto.
function camposGasto(datos) {
  return {
    fecha: datos.fecha,
    periodo: periodoDe(datos.fecha),
    tipo: datos.tipo,
    monto: Number(datos.monto),
    notas: datos.notas || '',
    tipoComprobante: datos.tipoComprobante,
    rucEmisor: datos.rucEmisor || '',
    razonSocialEmisor: datos.razonSocialEmisor || '',
    serieNumero: datos.serieNumero || '',
    comprobanteUrl: datos.comprobanteUrl || '',
    comprobantePath: datos.comprobantePath || '',
    motivoSinComprobante: datos.motivoSinComprobante || '',
  }
}

// Crea un gasto (queda "por revisar") y descuenta automáticamente del
// "capital" (adelanto) del usuario si es que tenía. Lo que no cubre el capital
// pasa a "pendiente" (monto que la empresa le debe devolver al usuario).
export async function crearPago({ empresaId, usuarioId, ...datos }) {
  if (!empresaId) throw new Error('Falta empresaId para registrar el pago.')
  const campos = camposGasto(datos)
  const pagoRef = doc(collection(db, 'pagos'))
  const usuarioRef = doc(db, 'usuarios', usuarioId)

  await runTransaction(db, async (tx) => {
    const usuarioSnap = await tx.get(usuarioRef)
    const usuarioData = usuarioSnap.data() || {}
    const capitalActual = Number(usuarioData.capital || 0)
    const pendienteActual = Number(usuarioData.pendiente || 0)

    const usadoDeCapital = Math.min(capitalActual, campos.monto)
    const resto = campos.monto - usadoDeCapital

    tx.set(pagoRef, {
      empresaId,
      usuarioId,
      ...campos,
      estadoRevision: 'pendiente',
      creadoEn: new Date().toISOString(),
    })

    tx.update(usuarioRef, {
      capital: capitalActual - usadoDeCapital,
      pendiente: pendienteActual + resto,
    })
  })
}

// Edita un gasto existente. Si estaba observado/rechazado, vuelve a quedar
// "por revisar" para que el administrador lo vea de nuevo.
export async function actualizarPago(pagoId, datos) {
  await updateDoc(doc(db, 'pagos', pagoId), {
    ...camposGasto(datos),
    factura: '', // campo antiguo, reemplazado por serieNumero
    estadoRevision: 'pendiente',
    actualizadoEn: new Date().toISOString(),
  })
}

export async function eliminarPago(pagoId) {
  await deleteDoc(doc(db, 'pagos', pagoId))
}

// Revisión de un gasto por un administrador.
// estado: 'aprobado' | 'observado' | 'rechazado' | 'pendiente'
export async function revisarPago(pagoId, { estado, comentario, adminId }) {
  await updateDoc(doc(db, 'pagos', pagoId), {
    estadoRevision: estado,
    comentarioRevision: comentario || '',
    revisadoPor: adminId,
    revisadoEn: new Date().toISOString(),
  })
}

// Aprueba varios gastos de una sola vez (máx. 500 por lote de Firestore).
export async function aprobarVarios(pagoIds, adminId) {
  const ahora = new Date().toISOString()
  for (let i = 0; i < pagoIds.length; i += 450) {
    const batch = writeBatch(db)
    pagoIds.slice(i, i + 450).forEach((id) => {
      batch.update(doc(db, 'pagos', id), {
        estadoRevision: 'aprobado',
        comentarioRevision: '',
        revisadoPor: adminId,
        revisadoEn: ahora,
      })
    })
    await batch.commit()
  }
}
