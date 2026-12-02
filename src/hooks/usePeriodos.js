import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, query, setDoc, where } from 'firebase/firestore'
import { db } from '../firebase'
import { periodoActual } from '../utils/dates'
import { useAuth } from '../context/AuthContext'
// Reglas de cierre de mes:
// - Por defecto, solo el mes EN CURSO es editable; los meses anteriores se
//   consideran cerrados automáticamente (nadie los puede editar).
// - El admin puede forzar una excepción guardando un documento en la colección
//   "periodos" (id: "<empresaId>_<YYYY-MM>") con { cerrado: true|false }.
//   Esto le permite tanto reabrir un mes viejo para corregir algo, como
//   cerrar anticipadamente el mes en curso ("Finalizar revisión de pagos").


export function useCierrePeriodo(periodo) {
  const [override, setOverride] = useState(undefined) // undefined = cargando, null = sin override
  const [cargando, setCargando] = useState(true)
  const { empresaId } = useAuth()

  useEffect(() => {
    if (!periodo || !empresaId) return
    setCargando(true)
    const ref = doc(db, 'periodos', `${empresaId}_${periodo}`)
    const unsub = onSnapshot(ref, (snap) => {
      setOverride(snap.exists() ? snap.data() : null)
      setCargando(false)
    })
    return unsub
  }, [periodo, empresaId])

  const esMesActual = periodo === periodoActual()
  let editable = esMesActual
  if (override) {
    editable = !override.cerrado
  }

  const cerrarPeriodo = async () => {
    await setDoc(doc(db, 'periodos', `${empresaId}_${periodo}`), {
      empresaId: empresaId,
      periodo,
      cerrado: true,
      actualizadoEn: new Date().toISOString(),
    })
  }

  const reabrirPeriodo = async () => {
    await setDoc(doc(db, 'periodos', `${empresaId}_${periodo}`), {
      empresaId: empresaId,
      periodo,
      cerrado: false,
      actualizadoEn: new Date().toISOString(),
    })
  }

  return { editable, cargando, cerrarPeriodo, reabrirPeriodo, esMesActual }
}

// Escucha TODOS los overrides de periodos de la empresa y arma un mapa
// { "YYYY-MM": true|false } (true = cerrado). Útil para saber, en una lista
// que mezcla pagos de varios meses, cuáles se pueden editar sin tener que
// crear un hook por cada fila.
export function useMapaPeriodos() {
  const { empresaId } = useAuth()
  const [mapa, setMapa] = useState({})

  useEffect(() => {
    if (!empresaId) return
    const q = query(collection(db, 'periodos'), where('empresaId', '==', empresaId))
    const unsub = onSnapshot(q, (snap) => {
      const m = {}
      snap.docs.forEach((d) => {
        const data = d.data()
        m[data.periodo] = data.cerrado
      })
      setMapa(m)
    })
    return unsub
  }, [empresaId])

  return mapa
}

export function esPeriodoEditable(periodo, mapaOverrides) {
  const override = mapaOverrides ? mapaOverrides[periodo] : undefined
  if (override !== undefined) return !override
  return periodo === periodoActual()
}
