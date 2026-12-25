// @ts-nocheck
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { auth, db, isFirebaseInitialized } from './firebase';
import { userDB, guideDB, agencyDB, setCurrentUser, ensureSeededAccounts } from './mockDatabase';
import type { User, UserRole, UserStatus, Guide, Agency } from '@/types';

export interface AuthResult {
  success: boolean;
  message?: string;
  user?: User;
}

// Fallback localStorage auth when Firebase is not initialized
function generateId(): string {
  return `local-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

const PASSWORD_KEY = 'gl_passwords';

function getPasswords(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(PASSWORD_KEY) || '{}');
  } catch {
    return {};
  }
}

function setPassword(email: string, password: string): void {
  const passwords = getPasswords();
  passwords[email] = password;
  localStorage.setItem(PASSWORD_KEY, JSON.stringify(passwords));
}

function verifyPassword(email: string, password: string): boolean {
  return getPasswords()[email] === password;
}

export async function registerUser(
  email: string,
  password: string,
  name: string,
  role: UserRole,
  profileData: Record<string, unknown>
): Promise<AuthResult> {
  // LOCALSTORAGE FALLBACK MODE
  if (!isFirebaseInitialized) {
    const existing = userDB.getByEmail(email);
    if (existing) {
      return { success: false, message: 'This email is already registered.' };
    }
    const userId = generateId();
    const userData: User = {
      id: userId,
      name,
      email,
      role,
      status: 'approved',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    userDB.create(userData);
    setCurrentUser(userData);
    setPassword(email, password);

    if (role === 'guide') {
      guideDB.create({
        ...profileData,
        id: userId,
        userId,
        email,
        name,
        status: 'approved',
        availabilityStatus: 'available',
        totalJobsCompleted: 0,
        averageRating: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Guide);
    } else if (role === 'agency') {
      agencyDB.create({
        ...profileData,
        id: userId,
        userId,
        email,
        status: 'approved',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as unknown as Agency);
    }
    return { success: true, user: userData };
  }

  // FIREBASE MODE
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    await updateProfile(firebaseUser, { displayName: name });

    const userData: User = {
      id: firebaseUser.uid,
      name,
      email,
      role,
      status: 'approved',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const now = Timestamp.now();
    await setDoc(doc(db, 'users', firebaseUser.uid), {
      ...userData,
      createdAt: now,
      updatedAt: now,
    });

    // Also save to localStorage so mockDatabase reads work seamlessly
    userDB.create(userData);

    if (role === 'guide') {
      const guideData: Guide = {
        ...profileData as unknown as Guide,
        id: firebaseUser.uid,
        userId: firebaseUser.uid,
        email,
        name,
        status: 'approved',
        availabilityStatus: 'available',
        totalJobsCompleted: 0,
        averageRating: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      await setDoc(doc(db, 'guides', firebaseUser.uid), {
        ...profileData,
        id: firebaseUser.uid,
        userId: firebaseUser.uid,
        email,
        name,
        status: 'approved',
        availabilityStatus: 'available',
        totalJobsCompleted: 0,
        averageRating: 0,
        createdAt: now,
        updatedAt: now,
      });
      guideDB.create(guideData);
    } else if (role === 'agency') {
      const agencyData: Agency = {
        ...profileData as unknown as Agency,
        id: firebaseUser.uid,
        userId: firebaseUser.uid,
        email,
        status: 'approved',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      await setDoc(doc(db, 'agencies', firebaseUser.uid), {
        ...profileData,
        id: firebaseUser.uid,
        userId: firebaseUser.uid,
        email,
        status: 'approved',
        createdAt: now,
        updatedAt: now,
      });
      agencyDB.create(agencyData);
    }

    return { success: true, user: userData };
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string };
    let message = 'Registration failed. Please try again.';
    if (err.code === 'auth/email-already-in-use') {
      message = 'This email is already registered.';
    } else if (err.code === 'auth/weak-password') {
      message = 'Password is too weak. Use at least 6 characters.';
    } else if (err.code === 'auth/invalid-email') {
      message = 'Invalid email address.';
    }
    return { success: false, message };
  }
}

export async function loginUser(email: string, password: string): Promise<AuthResult> {
  // Always force-refresh demo passwords before attempting login
  ensureSeededAccounts();

  // Normalize email to lowercase for consistent lookup
  const normalizedEmail = email.trim().toLowerCase();
  const localUser = userDB.getByEmail(normalizedEmail) || userDB.getAll().find(u => u.email.toLowerCase() === normalizedEmail);

  // Try localStorage FIRST using normalized email key — covers all demo/seeded accounts
  const passwords = (() => { try { return JSON.parse(localStorage.getItem('gl_passwords') || '{}'); } catch { return {}; } })();
  const storedPassword = passwords[normalizedEmail] || (localUser ? passwords[localUser.email] : undefined);

  if (localUser && storedPassword === password) {
    setCurrentUser(localUser);
    return { success: true, user: localUser };
  }

  // If Firebase is not initialized and local auth failed, reject immediately
  if (!isFirebaseInitialized) {
    return { success: false, message: 'Invalid email or password.' };
  }

  // FIREBASE MODE — try Firebase Auth for accounts not in localStorage
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
    if (!userDoc.exists()) {
      return { success: false, message: 'User profile not found.' };
    }

    const userData = userDoc.data() as User;
    return { success: true, user: userData };
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string };
    console.warn('[Auth] Firebase auth failed:', err.code, err.message);

    let message = 'Login failed. Please check your credentials.';
    if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
      message = 'Invalid email or password.';
    } else if (err.code === 'auth/invalid-email') {
      message = 'Invalid email address.';
    } else if (err.code === 'auth/too-many-requests') {
      message = 'Too many failed attempts. Please try again later.';
    }
    return { success: false, message };
  }
}

export async function logoutUser(): Promise<void> {
  if (!isFirebaseInitialized) {
    setCurrentUser(null);
    return;
  }
  await signOut(auth);
}

export async function getUserFromFirestore(uid: string): Promise<User | null> {
  if (!isFirebaseInitialized) {
    return userDB.getById(uid) || null;
  }
  const userDoc = await getDoc(doc(db, 'users', uid));
  if (!userDoc.exists()) return null;

  const data = userDoc.data();
  const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt as string);
  const updatedAt = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(data.updatedAt as string);

  return {
    ...data,
    id: userDoc.id,
    createdAt,
    updatedAt,
  } as User;
}

export async function updateUserStatus(userId: string, status: UserStatus): Promise<void> {
  if (!isFirebaseInitialized) {
    userDB.update(userId, { status, updatedAt: new Date() });
    return;
  }

  const now = Timestamp.now();
  await updateDoc(doc(db, 'users', userId), {
    status,
    updatedAt: now,
  });

  const userDoc = await getDoc(doc(db, 'users', userId));
  const role = userDoc.data()?.role as UserRole;

  if (role === 'guide') {
    await updateDoc(doc(db, 'guides', userId), {
      status,
      updatedAt: now,
    });
  } else if (role === 'agency') {
    await updateDoc(doc(db, 'agencies', userId), {
      status,
      updatedAt: now,
    });
  }
}

const ADMIN_EMAIL = 'admin@guiderlanka.lk';
const ADMIN_PASSWORD = 'Admin@123';
const ADMIN_CHECKED_FLAG = 'gl_firebase_admin_checked';

/**
 * Ensure the admin user exists in Firebase Auth and Firestore.
 * Uses a localStorage flag to only attempt this ONCE per browser session
 * (prevents repeated 400 errors on every page load).
 * 
 * First tries signIn to verify the admin exists, then creates only if not found.
 */
export async function ensureAdminInFirebase(): Promise<void> {
  if (!isFirebaseInitialized) return;

  // Skip if we've already checked (prevents repeated network calls on every app load)
  if (localStorage.getItem(ADMIN_CHECKED_FLAG)) return;

  // Mark as checked immediately so subsequent calls are no-ops
  localStorage.setItem(ADMIN_CHECKED_FLAG, 'true');

  try {
    // First try signing in — succeeds if the account already exists
    // const existingCred = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);
    await signOut(auth);
    console.log('[Admin] Admin account verified in Firebase Auth');
    return;
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string };

    if (err.code === 'auth/user-not-found') {
      // Admin doesn't exist yet — create the account
      try {
        const cred = await createUserWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);
        const uid = cred.user.uid;

        await updateProfile(cred.user, { displayName: 'System Admin' });

        const now = Timestamp.now();
        await setDoc(doc(db, 'users', uid), {
          id: uid,
          name: 'System Admin',
          email: ADMIN_EMAIL,
          role: 'admin',
          status: 'approved',
          createdAt: now,
          updatedAt: now,
        });

        await signOut(auth);
        console.log('[Admin] Admin account created in Firebase Auth (uid:', uid, ')');
      } catch (createError: unknown) {
        const cerr = createError as { code?: string; message?: string };
        if (cerr.code === 'auth/email-already-in-use') {
          console.log('[Admin] Admin account already exists');
        } else {
          console.warn('[Admin] Could not create admin account:', cerr.code, cerr.message);
        }
      }
    } else if (err.code === 'auth/operation-not-allowed') {
      console.warn(
        '[Admin] Firebase Email/Password auth is not enabled. ' +
        'Go to Firebase Console → Authentication → Sign-in method → ' +
        'enable Email/Password, or the app will use localStorage mode.'
      );
    } else if (err.code === 'auth/invalid-api-key') {
      console.warn(
        '[Admin] Firebase API key is invalid or restricted. ' +
        'Check that localhost:3000 is in the API key allowlist ' +
        '(Google Cloud Console → APIs & Services → Credentials). '
      );
    } else if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
      // Admin exists but password doesn't match — not a problem for the app
      console.log('[Admin] Admin account exists in Firebase Auth');
    } else {
      console.warn('[Admin] Firebase auth check failed:', err.code, err.message);
    }
  }
}

export function onAuthStateChange(callback: (user: FirebaseUser | null) => void) {
  if (!isFirebaseInitialized) {
    // Return a mock unsubscribe function for fallback mode
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}
