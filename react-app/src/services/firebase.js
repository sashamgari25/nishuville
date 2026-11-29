import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// Client-side Firebase configuration is public by design; access is enforced
// by Firestore Security Rules, not by hiding the web API key.
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

export const app = initializeApp(config);
export const db = getFirestore(app);
