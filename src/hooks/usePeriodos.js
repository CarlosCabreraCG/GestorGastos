import { useEffect, useState } from 'react'
import { collection, deleteField, doc, onSnapshot, query, setDoc, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase'
import { periodoActual } from '../utils/dates'
import { useAuth } from '../context/AuthContext'

// Reglas de bloqueo por mes (por empresa):
// - Solo el mes EN CURSO está abierto para registrar/editar gastos.
// - Los meses anteriores quedan bloqueados automáticamente.
// - Un administrador puede DESBLOQUEAR TEMPORALMENTE un mes, para todos los
//   trabajadores o solo para uno, hasta una fecha/hora. Al vencer, el mes se
//   vuelve a bloquear solo.
// - Un administrador también puede cerrar anticipadamente el mes en curso
//   ("Finalizar revisión de pagos") y volver a abrirlo.
//
// Documento: periodos/<empresaId>_<YYYY-MM>
// {
//   empresaId, periodo,
//   cerrado: boolean,                                // cierre anticipado del mes en curso
//   desbloqueoGeneral: { hasta: ISO, por: uid } | null,
//   desbloqueosUsuario: { [usuarioId]: { hasta: ISO, por: uid } },
// }

function refPeriodo(empresaId, periodo) {
  return doc(db, 'periodos', `${empresaId}_${periodo}`)
}

// Escucha todos los documentos de periodos de la empresa: { 'YYYY-MM': data }.
// Además re-renderiza cada 30 s para que los desbloqueos vencidos se apliquen solos.
export function useMapaPeriodos() {
  const { empresaId } = useAuth()
  const [mapa, setMapa] = useState({})
  const [, setTick] = useState(0)

  useEffect(() => {
    if (!empresaId) return
    const q = query(collection(db, 'periodos'), where('empresaId', '==', empresaId))
    const unsub = onSnapshot(q, (snap) => {
      const m = {}
      snap.docs.forEach((d) => {
        const data = d.data()
        m[data.periodo] = data
      })
      setMapa(m)
    })
    return unsub
  }, [empresaId])

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30000)
    return () => clearInterval(id)
  }, [])

  return mapa
}

function vigente(desbloqueo, ahora) {
  return Boolean(desbloqueo?.hasta) && new Date(desbloqueo.hasta) > ahora
}

// Devuelve el desbloqueo vigente que aplica a este usuario (el que vence más tarde), o null.
export function desbloqueoVigente(info, usuarioId, ahora = new Date()) {
  if (!info) return null
  const candidatos = []
  if (vigente(info.desbloqueoGeneral, ahora)) candidatos.push({ ...info.desbloqueoGeneral, general: true })
  const propio = usuarioId ? info.desbloqueosUsuario?.[usuarioId] : null
  if (vigente(propio, ahora)) candidatos.push({ ...propio, general: false })
  candidatos.sort((a, b) => (a.hasta < b.hasta ? 1 : -1))
  return candidatos[0] || null
}

// ¿Puede este usuario registrar/editar/eliminar gastos de este mes?
export function esPeriodoEditable(periodo, mapa, usuarioId, ahora = new Date()) {
  const info = mapa?.[periodo]
  if (desbloqueoVigente(info, usuarioId, ahora)) return true
  const actual = periodoActual()
  if (periodo === actual) return !info?.cerrado
  return false
}

// Lista de desbloqueos vigentes del mes (para mostrar al admin).
export function desbloqueosActivos(info, ahora = new Date()) {
  if (!info) return []
  const lista = []
  if (vigente(info.desbloqueoGeneral, ahora)) lista.push({ usuarioId: null, ...info.desbloqueoGeneral })
  Object.entries(info.desbloqueosUsuario || {}).forEach(([usuarioId, d]) => {
    if (vigente(d, ahora)) lista.push({ usuarioId, ...d })
  })
  return lista
}

export async function cerrarMesActual(empresaId, periodo) {
  await setDoc(
    refPeriodo(empresaId, periodo),
    { empresaId, periodo, cerrado: true, actualizadoEn: new Date().toISOString() },
    { merge: true }
  )
}

export async function reabrirMesActual(empresaId, periodo) {
  await setDoc(
    refPeriodo(empresaId, periodo),
    { empresaId, periodo, cerrado: false, actualizadoEn: new Date().toISOString() },
    { merge: true }
  )
}

// usuarioId = null => desbloqueo para todos los trabajadores de la empresa.
export async function desbloquearTemporalmente(empresaId, periodo, { usuarioId, horas, adminId }) {
  const hasta = new Date(Date.now() + Number(horas) * 3600 * 1000).toISOString()
  const valor = { hasta, por: adminId, creadoEn: new Date().toISOString() }
  const cambios = usuarioId ? { desbloqueosUsuario: { [usuarioId]: valor } } : { desbloqueoGeneral: valor }
  await setDoc(
    refPeriodo(empresaId, periodo),
    { empresaId, periodo, ...cambios, actualizadoEn: new Date().toISOString() },
    { merge: true }
  )
}

export async function revocarDesbloqueo(empresaId, periodo, usuarioId) {
  const campo = usuarioId ? `desbloqueosUsuario.${usuarioId}` : 'desbloqueoGeneral'
  await updateDoc(refPeriodo(empresaId, periodo), {
    [campo]: deleteField(),
    actualizadoEn: new Date().toISOString(),
  })
}
