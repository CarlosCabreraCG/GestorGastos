// Crea una empresa nueva y su primer administrador en Firestore.
//
// Uso (desde la raíz del proyecto, con el archivo .env configurado):
//   node scripts/crear-empresa.mjs "Mi Empresa S.A.C." 20123456789 admin@miempresa.com "Nombre Admin" contraseña123
//
// El RUC es opcional: usa "-" para omitirlo.
// Requiere que las reglas de Firestore permitan escribir en "empresas" y "usuarios".
import { readFileSync } from 'node:fs'
import { initializeApp } from 'firebase/app'
import { addDoc, collection, getDocs, getFirestore, query, where } from 'firebase/firestore'

function leerEnv() {
  const env = {}
  for (const linea of readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return env
}

const [nombreEmpresa, ruc, email, nombreAdmin, password] = process.argv.slice(2)
if (!nombreEmpresa || !email || !nombreAdmin || !password) {
  console.error('Uso: node scripts/crear-empresa.mjs "<empresa>" <ruc|-> <correo-admin> "<nombre-admin>" <contraseña>')
  process.exit(1)
}

const env = leerEnv()
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
})
const db = getFirestore(app)

const emailNorm = email.trim().toLowerCase()
const existentes = await getDocs(query(collection(db, 'usuarios'), where('email', '==', emailNorm)))
if (!existentes.empty) {
  console.error(`Ya existe un usuario con el correo ${emailNorm}.`)
  process.exit(1)
}

const ahora = new Date().toISOString()
const empresaRef = await addDoc(collection(db, 'empresas'), {
  nombre: nombreEmpresa,
  ruc: ruc && ruc !== '-' ? ruc : '',
  driveUrl: '',
  creadoEn: ahora,
})
await addDoc(collection(db, 'usuarios'), {
  empresaId: empresaRef.id,
  nombre: nombreAdmin,
  email: emailNorm,
  password,
  rol: 'admin',
  activo: true,
  creadoEn: ahora,
})

console.log(`Empresa creada: ${nombreEmpresa} (id: ${empresaRef.id})`)
console.log(`Administrador: ${emailNorm}`)
process.exit(0)
