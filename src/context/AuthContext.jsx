import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { db, EMPRESA_ID } from '../firebase'

// NOTA IMPORTANTE (MVP):
// No se usa Firebase Authentication. Los "usuarios" son simplemente documentos
// en la colección "usuarios" de Firestore, con campos email/password en texto
// plano. Esto es intencional para un MVP muy básico: el propio dueño del
// proyecto crea/edita/borra usuarios directamente desde la consola de Firebase.
// NO usar este esquema en producción real sin agregar seguridad adecuada.

const AuthContext = createContext(null)
const STORAGE_KEY = 'gastos_app_sesion'

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [cargandoSesion, setCargandoSesion] = useState(true)

  // Al cargar la app, recupera la sesión guardada (si existe) y re-valida
  // contra Firestore por si el usuario fue editado/eliminado.
  useEffect(() => {
    const restaurar = async () => {
      try {
        const guardado = localStorage.getItem(STORAGE_KEY)
        if (guardado) {
          const { id } = JSON.parse(guardado)
          const snap = await getDoc(doc(db, 'usuarios', id))
          if (snap.exists()) {
            setUsuario({ id: snap.id, ...snap.data() })
          } else {
            localStorage.removeItem(STORAGE_KEY)
          }
        }
      } catch (e) {
        console.error('Error restaurando sesión', e)
      } finally {
        setCargandoSesion(false)
      }
    }
    restaurar()
  }, [])

  const login = useCallback(async (email, password) => {
    const emailNormalizado = email.trim().toLowerCase()
    const q = query(
      collection(db, 'usuarios'),
      where('email', '==', emailNormalizado),
      where('empresaId', '==', EMPRESA_ID)
    )
    const snap = await getDocs(q)
    if (snap.empty) {
      throw new Error('No existe un usuario con ese correo en esta empresa.')
    }
    const docSnap = snap.docs[0]
    const data = docSnap.data()
    if (data.password !== password) {
      throw new Error('Contraseña incorrecta.')
    }
    const usuarioLogueado = { id: docSnap.id, ...data }
    setUsuario(usuarioLogueado)
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: docSnap.id }))
    return usuarioLogueado
  }, [])

  const logout = useCallback(() => {
    setUsuario(null)
    localStorage.removeItem(STORAGE_KEY)
  }, [])

  return (
    <AuthContext.Provider value={{ usuario, login, logout, cargandoSesion, esAdmin: usuario?.rol === 'admin' }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
