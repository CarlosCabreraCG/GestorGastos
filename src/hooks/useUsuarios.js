import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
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
