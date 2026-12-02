// firebase.js
import { initializeApp } from 'firebase/app'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { connectStorageEmulator, getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)

// Subida de fotos de comprobantes a Firebase Storage. Se desactiva si no hay
// bucket configurado o si VITE_SUBIDA_COMPROBANTES=off (en ese caso los
// usuarios solo pueden pegar un enlace, por ejemplo de Google Drive).
const subidaHabilitada =
  Boolean(firebaseConfig.storageBucket) && import.meta.env.VITE_SUBIDA_COMPROBANTES !== 'off'

export const storage = subidaHabilitada ? getStorage(app) : null

// Desarrollo local con Firebase Emulator Suite (ver README):
// VITE_USAR_EMULADORES=true  =>  Firestore en localhost:8080 y Storage en localhost:9199
if (import.meta.env.VITE_USAR_EMULADORES === 'true') {
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  if (storage) connectStorageEmulator(storage, '127.0.0.1', 9199)
  console.info('[firebase] Usando emuladores locales')
}
