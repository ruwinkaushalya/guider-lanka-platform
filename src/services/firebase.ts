import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

const requiredFields = ['apiKey', 'authDomain', 'projectId', 'appId'] as const;
const placeholderValues = ['your_api_key_here', 'your_project_id', 'your_project', 'your_app_id', 'your_sender_id'];
const missingFields = requiredFields.filter(f => {
  const val = firebaseConfig[f];
  return !val || placeholderValues.some(p => val.toString().includes(p));
});

export const isFirebaseInitialized = missingFields.length === 0;

let app: ReturnType<typeof initializeApp>;
let auth: ReturnType<typeof getAuth>;
let db: ReturnType<typeof getFirestore>;
let storage: ReturnType<typeof getStorage>;

if (isFirebaseInitialized) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
} else {
  console.warn(
    `[Firebase] Missing required config: ${missingFields.join(', ')}. ` +
    `Please set VITE_FIREBASE_* environment variables in your .env file. ` +
    `Falling back to localStorage-only mode.`
  );
  // Create dummy exports to prevent crashes
  auth = {} as ReturnType<typeof getAuth>;
  db = {} as ReturnType<typeof getFirestore>;
  storage = {} as ReturnType<typeof getStorage>;
}

export { auth, db, storage };
export default app!;
