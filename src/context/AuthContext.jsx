// AuthContext.jsx
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { db } from '../firebase'

const AuthContext = createContext(null)
const STORAGE_KEY = 'gastos_app_sesion'

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [empresa, setEmpresa] = useState(null)
  const [cargandoSesion, setCargandoSesion] = useState(true)

  useEffect(() => {
    const restaurar = async () => {
      try {
        const guardado = localStorage.getItem(STORAGE_KEY)
        if (guardado) {
          const { id, empresaId } = JSON.parse(guardado)
          const [userSnap, empresaSnap] = await Promise.all([
            getDoc(doc(db, 'usuarios', id)),
            getDoc(doc(db, 'empresas', empresaId)),
          ])
          if (userSnap.exists() && empresaSnap.exists()) {
            setUsuario({ id: userSnap.id, ...userSnap.data() })
            setEmpresa({ id: empresaSnap.id, ...empresaSnap.data() })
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
      where('email', '==', emailNormalizado)
    )
    const snap = await getDocs(q)
    if (snap.empty) {
      throw new Error('No existe un usuario con ese correo.')
    }

    let docSnap = null
    for (const d of snap.docs) {
      if (d.data().password === password) {
        docSnap = d
        break
      }
    }

    if (!docSnap) {
      throw new Error('Contraseña incorrecta.')
    }

    const data = docSnap.data()
    const empresaSnap = await getDoc(doc(db, 'empresas', data.empresaId))
    if (!empresaSnap.exists()) {
      throw new Error('La empresa asociada no existe.')
    }

    const usuarioLogueado = { id: docSnap.id, ...data }
    const empresaData = { id: empresaSnap.id, ...empresaSnap.data() }

    setUsuario(usuarioLogueado)
    setEmpresa(empresaData)
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: docSnap.id, empresaId: data.empresaId }))
    return usuarioLogueado
  }, [])

  const logout = useCallback(() => {
    setUsuario(null)
    setEmpresa(null)
    localStorage.removeItem(STORAGE_KEY)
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