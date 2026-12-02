// AuthContext.jsx
// MVP: el login compara correo/contraseña contra la colección "usuarios" de
// Firestore (no usa Firebase Authentication). Ver README.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { collection, doc, getDoc, getDocs, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase'

const AuthContext = createContext(null)
const STORAGE_KEY = 'gastos_app_sesion'

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null) // { id, empresaId }
  const [usuario, setUsuario] = useState(null)
  const [empresa, setEmpresa] = useState(null)
  const [cargandoSesion, setCargandoSesion] = useState(true)

  const logout = useCallback(() => {
    setSesion(null)
    setUsuario(null)
    setEmpresa(null)
    localStorage.removeItem(STORAGE_KEY)
  }, [])

  // Restaurar sesión guardada.
  useEffect(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY)
      if (guardado) setSesion(JSON.parse(guardado))
      else setCargandoSesion(false)
    } catch {
      localStorage.removeItem(STORAGE_KEY)
      setCargandoSesion(false)
    }
  }, [])

  // Mientras haya sesión, escuchar en tiempo real el usuario y su empresa:
  // si un admin lo desactiva, le cambia el rol o se edita la empresa, se aplica al instante.
  useEffect(() => {
    if (!sesion) return
    let usuarioListo = false
    let empresaListo = false
    const terminar = () => {
      if (usuarioListo && empresaListo) setCargandoSesion(false)
    }
    const unsubUsuario = onSnapshot(
      doc(db, 'usuarios', sesion.id),
      (snap) => {
        const data = snap.data()
        if (!snap.exists() || data.activo === false || data.empresaId !== sesion.empresaId) {
          logout()
          setCargandoSesion(false)
          return
        }
        setUsuario({ id: snap.id, ...data })
        usuarioListo = true
        terminar()
      },
      (err) => {
        console.error('Error leyendo usuario', err)
        setCargandoSesion(false)
      }
    )
    const unsubEmpresa = onSnapshot(
      doc(db, 'empresas', sesion.empresaId),
      (snap) => {
        if (!snap.exists()) {
          logout()
          setCargandoSesion(false)
          return
        }
        setEmpresa({ id: snap.id, ...snap.data() })
        empresaListo = true
        terminar()
      },
      (err) => {
        console.error('Error leyendo empresa', err)
        setCargandoSesion(false)
      }
    )
    return () => {
      unsubUsuario()
      unsubEmpresa()
    }
  }, [sesion, logout])

  const login = useCallback(async (email, password) => {
    const emailNormalizado = email.trim().toLowerCase()
    const snap = await getDocs(query(collection(db, 'usuarios'), where('email', '==', emailNormalizado)))
    if (snap.empty) {
      throw new Error('No existe un usuario con ese correo.')
    }

    const docSnap = snap.docs.find((d) => d.data().password === password)
    if (!docSnap) {
      throw new Error('Contraseña incorrecta.')
    }

    const data = docSnap.data()
    if (data.activo === false) {
      throw new Error('Tu usuario está desactivado. Habla con un administrador de tu empresa.')
    }
    const empresaSnap = await getDoc(doc(db, 'empresas', data.empresaId))
    if (!empresaSnap.exists()) {
      throw new Error('La empresa asociada no existe.')
    }

    const nuevaSesion = { id: docSnap.id, empresaId: data.empresaId }
    setUsuario({ id: docSnap.id, ...data })
    setEmpresa({ id: empresaSnap.id, ...empresaSnap.data() })
    setSesion(nuevaSesion)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nuevaSesion))
  }, [])

  return (
    <AuthContext.Provider
      value={{
        usuario,
        empresa,
        empresaId: empresa?.id || null,
        login,
        logout,
        cargandoSesion,
        esAdmin: usuario?.rol === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
