// @ts-nocheck
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { User } from '@/types';
import { isFirebaseInitialized, auth } from '@/services/firebase';
import { loginUser, logoutUser, getUserFromFirestore, onAuthStateChange, ensureAdminInFirebase } from '@/services/firebaseAuth';
import { seedDatabase, getCurrentUser, setCurrentUser as persistCurrentUser, syncAllFromFirestore, ensureSeededAccounts } from '@/services/mockDatabase';
import { apiAuth } from '@/services/api';
import { setAuthToken, clearAuthToken } from '@/services/authToken';
import type { User as FirebaseUser } from 'firebase/auth';

interface AuthContextType {
  currentUser: User | null;
  userProfile: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isGuide: boolean;
  isAgency: boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    // Always try to rehydrate from localStorage first
    // This preserves demo accounts across page refreshes
    return getCurrentUser();
  });
  const [loading, setLoading] = useState(() => isFirebaseInitialized);

  const fetchUser = useCallback(async (firebaseUser: FirebaseUser | null) => {
    if (!firebaseUser) {
      // Don't clear currentUser if we have a localStorage user
      // This preserves demo accounts across page refreshes
      const localUser = getCurrentUser();
      if (localUser) {
        setCurrentUser(localUser);
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
      return;
    }

    try {
      const userData = await getUserFromFirestore(firebaseUser.uid);
      setCurrentUser(userData);
    } catch (error) {
      // Firebase may be misconfigured — fall back to localStorage
      const localUser = getCurrentUser();
      if (localUser) {
        setCurrentUser(localUser);
      } else {
        setCurrentUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    seedDatabase();
    ensureSeededAccounts();

    // If Firebase isn't initialized, still attempt to hydrate user from stored API token
    if (!isFirebaseInitialized) {
      // If a dev token exists, try to restore the user from localStorage/currentUser
      const token = localStorage.getItem('gl_api_token');
      if (token) {
        const stored = getCurrentUser();
        if (stored) setCurrentUser(stored);
      }
      return;
    }

    // Ensure admin account exists in Firebase Auth on first load
    ensureAdminInFirebase();

    // Sync data from Firestore into localStorage on app load
    syncAllFromFirestore().then(() => {
      // Re-seed demo accounts after Firestore sync (sync may have overwritten demo profiles)
      ensureSeededAccounts();
      setLoading(false);
    });

    const unsubscribe = onAuthStateChange((firebaseUser) => {
      fetchUser(firebaseUser);
    });
    return () => unsubscribe();
  }, [fetchUser]);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      // 1. Try to get an API token from the backend (dev-login)
      try {
        const apiResult = await apiAuth.devLogin(email, password);
        if (apiResult.success && apiResult.token && apiResult.user) {
          setAuthToken(apiResult.token);
          // Convert API response to User type and set as current user
          const user: User = {
            id: apiResult.user.id || apiResult.user.uid,
            email: apiResult.user.email,
            name: apiResult.user.name || apiResult.user.displayName,
            role: apiResult.user.role as any,
            status: apiResult.user.status as any,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          setCurrentUser(user);
          try { persistCurrentUser(user); } catch (e) { /* ignore persistence errors */ }
          return { success: true, message: 'Login successful.', user };
        }
      } catch (apiError) {
        // Backend may not be running — that's OK, fall through to local auth
        console.log('[Auth] Backend login not available, using local auth:', (apiError as Error).message);
      }

      // 2. Local auth (Firebase + localStorage fallback)
      const result = await loginUser(email, password);
      if (result.success && result.user) {
        setCurrentUser(result.user);
        try { persistCurrentUser(result.user); } catch (e) { /* ignore persistence errors */ }
      }
      return result;
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'An unexpected error occurred.' };
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await logoutUser();
      setCurrentUser(null);
      clearAuthToken();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!isFirebaseInitialized) {
      setCurrentUser(getCurrentUser());
      return;
    }
    // Firebase mode: use auth.currentUser from firebase/auth
    if (auth.currentUser) {
      await fetchUser(auth.currentUser);
    }
  }, [fetchUser]);

  const value: AuthContextType = {
    currentUser,
    userProfile: currentUser,
    loading,
    login,
    logout,
    isAdmin: currentUser?.role === 'admin',
    isGuide: currentUser?.role === 'guide',
    isAgency: currentUser?.role === 'agency',
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
