// firebase.js
import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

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
