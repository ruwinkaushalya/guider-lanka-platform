const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { InMemoryStore } = require('./dataStore');
const { seedDataStore } = require('./seedData');

// Always create & seed the in-memory store — it's the primary dev data store
const memStore = new InMemoryStore();
seedDataStore(memStore);

// Wrap in-memory store to expose the same db.collection() interface
const inMemoryDb = {
  collection: (name) => memStore.collection(name),
  batch: () => memStore.batch(),
};

let isFirebaseAdminInitialized = false;
let auth = null;
let db = inMemoryDb; // Always use in-memory store as primary data source

// Also try to initialize Firebase Admin for Firebase Auth token verification
// But DO NOT use Firestore as the primary db — keep using in-memory store
const requiredEnvVars = [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
];

const missingVars = requiredEnvVars.filter(
  (key) => !process.env[key] || process.env[key].includes('your_')
);

if (missingVars.length === 0) {
  try {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });

    auth = getAuth();
    isFirebaseAdminInitialized = true;
    console.log('[Firebase Admin] Initialized successfully for token verification.');
  } catch (err) {
    console.warn('[Firebase Admin] Failed to initialize:', err.message);
  }
}

console.log('[DataStore] Using in-memory store seeded with demo data.');

module.exports = { auth, db, isFirebaseAdminInitialized };
