// Carga datos de ejemplo en el EMULADOR de Firestore (nunca en producción).
// Uso: npm run emuladores   (en otra terminal)   y luego   npm run seed:emulador
import { initializeApp } from 'firebase/app'
import { connectFirestoreEmulator, doc, getFirestore, setDoc } from 'firebase/firestore'

const app = initializeApp({ projectId: 'demo-gastos', apiKey: 'demo-key' })
const db = getFirestore(app)
connectFirestoreEmulator(db, '127.0.0.1', 8080)

const hoy = new Date()
const pad = (n) => String(n).padStart(2, '0')
const periodo = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
const fecha = (d, dia) => `${periodo(d)}-${pad(dia)}`
const mesPasado = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)
const ahora = new Date().toISOString()

await setDoc(doc(db, 'empresas', 'demo'), { nombre: 'Demo S.A.C.', ruc: '20100047218', driveUrl: '', creadoEn: ahora })
await setDoc(doc(db, 'empresas', 'otra'), { nombre: 'Otra Empresa', ruc: '', driveUrl: '', creadoEn: ahora })

const usuarios = [
  { id: 'admin1', empresaId: 'demo', nombre: 'Ana Admin', email: 'admin@demo.com', password: 'admin123', rol: 'admin' },
  { id: 'user1', empresaId: 'demo', nombre: 'Luis Trabajador', email: 'luis@demo.com', password: 'luis123', rol: 'user' },
  { id: 'user2', empresaId: 'demo', nombre: 'María Ventas', email: 'maria@demo.com', password: 'maria123', rol: 'user' },
  { id: 'otro1', empresaId: 'otra', nombre: 'Admin Otra', email: 'admin@otra.com', password: 'otra123', rol: 'admin' },
]
for (const { id, ...u } of usuarios) await setDoc(doc(db, 'usuarios', id), { ...u, activo: true, creadoEn: ahora })

const pagos = [
  // Registro antiguo (antes de los comprobantes): solo tenía "factura" como texto.
  { id: 'p1', usuarioId: 'user1', fecha: fecha(mesPasado, 10), tipo: 'transporte_taxi', monto: 25, factura: 'B001-123', notas: '' },
  { id: 'p2', usuarioId: 'user1', fecha: fecha(mesPasado, 15), tipo: 'hospedaje', monto: 180, tipoComprobante: 'factura', rucEmisor: '20100047218', serieNumero: 'F001-000045', comprobanteUrl: 'https://example.com/f1.jpg', estadoRevision: 'aprobado' },
  { id: 'p3', usuarioId: 'user1', fecha: fecha(hoy, 1), tipo: 'alimentacion', monto: 35.5, tipoComprobante: 'boleta', serieNumero: 'B002-77', comprobanteUrl: 'https://example.com/b1.jpg', estadoRevision: 'pendiente' },
  { id: 'p4', usuarioId: 'user2', fecha: fecha(hoy, 1), tipo: 'transporte_taxi', monto: 15, tipoComprobante: 'sin_comprobante', motivoSinComprobante: 'Taxi informal', estadoRevision: 'pendiente' },
  { id: 'p9', usuarioId: 'otro1', empresaId: 'otra', fecha: fecha(hoy, 1), tipo: 'hospedaje', monto: 999, tipoComprobante: 'boleta', estadoRevision: 'pendiente' },
]
for (const { id, empresaId = 'demo', ...p } of pagos) {
  await setDoc(doc(db, 'pagos', id), { empresaId, periodo: p.fecha.slice(0, 7), notas: '', creadoEn: ahora, ...p })
}

await setDoc(doc(db, 'movimientos', 'm1'), {
  empresaId: 'demo', usuarioId: 'user1', tipo: 'adelanto', monto: 300, fecha: fecha(mesPasado, 1),
  periodo: periodo(mesPasado), nota: 'Viáticos', comprobanteUrl: '', registradoPor: 'admin1', creadoEn: ahora,
})

console.log('Datos de ejemplo cargados en el emulador.')
console.log('Usuarios: admin@demo.com / admin123 · luis@demo.com / luis123 · maria@demo.com / maria123 · admin@otra.com / otra123')
process.exit(0)
