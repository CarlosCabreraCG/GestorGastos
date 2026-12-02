import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'

export function useUsuariosEmpresa() {
  const [usuarios, setUsuarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const { empresaId } = useAuth()
  useEffect(() => {
    if (!empresaId) return
    const q = query(collection(db, 'usuarios'), where('empresaId', '==', empresaId))
    const unsub = onSnapshot(q, (snap) => {
      setUsuarios(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setCargando(false)
    })
    return unsub
  }, [empresaId])

  return { usuarios, cargando }
}

// Deriva el "estado" visible a partir de capital/pendiente guardados en el usuario.
export function estadoDeUsuario(u) {
  const pendiente = Number(u.pendiente || 0)
  const capital = Number(u.capital || 0)
  if (pendiente > 0) return { estado: 'por_pagar', monto: pendiente }
  if (capital > 0) return { estado: 'con_capital', monto: capital }
  return { estado: 'pagado', monto: 0 }
}

export async function marcarComoPagado(usuarioId) {
  await updateDoc(doc(db, 'usuarios', usuarioId), { pendiente: 0 })
}

export async function actualizarCapital(usuarioId, nuevoCapital) {
  await updateDoc(doc(db, 'usuarios', usuarioId), { capital: Number(nuevoCapital) })
}
