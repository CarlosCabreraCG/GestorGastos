import { addDoc, collection, doc, getDocs, query, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase'

// Datos de la empresa: { nombre, ruc, driveUrl, creadoEn }
export async function actualizarEmpresa(empresaId, { nombre, ruc, driveUrl }) {
  await updateDoc(doc(db, 'empresas', empresaId), {
    nombre: nombre.trim(),
    ruc: ruc || '',
    driveUrl: driveUrl || '',
    actualizadoEn: new Date().toISOString(),
  })
}

// ---- Usuarios ----
// OJO (MVP): las contraseñas se guardan en texto plano en Firestore, igual que
// el login actual. Ver README: lo recomendable es migrar a Firebase Authentication.

async function emailEnUso(email, excluirId = null) {
  const snap = await getDocs(query(collection(db, 'usuarios'), where('email', '==', email)))
  return snap.docs.some((d) => d.id !== excluirId)
}

export async function crearUsuario(empresaId, { nombre, email, password, rol }) {
  const emailNorm = email.trim().toLowerCase()
  if (await emailEnUso(emailNorm)) throw new Error('Ya existe un usuario con ese correo (en esta u otra empresa).')
  await addDoc(collection(db, 'usuarios'), {
    empresaId,
    nombre: nombre.trim(),
    email: emailNorm,
    password,
    rol: rol === 'admin' ? 'admin' : 'user',
    activo: true,
    creadoEn: new Date().toISOString(),
  })
}

export async function actualizarUsuario(usuarioId, { nombre, email, rol, activo, password }) {
  const cambios = { actualizadoEn: new Date().toISOString() }
  if (nombre !== undefined) cambios.nombre = nombre.trim()
  if (email !== undefined) {
    const emailNorm = email.trim().toLowerCase()
    if (await emailEnUso(emailNorm, usuarioId)) throw new Error('Ya existe otro usuario con ese correo.')
    cambios.email = emailNorm
  }
  if (rol !== undefined) cambios.rol = rol === 'admin' ? 'admin' : 'user'
  if (activo !== undefined) cambios.activo = Boolean(activo)
  if (password) cambios.password = password
  await updateDoc(doc(db, 'usuarios', usuarioId), cambios)
}
