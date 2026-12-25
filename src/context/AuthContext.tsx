import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
import { clearPrivateOfflineData } from '../lib/offlineCache';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  DEFAULT_COMMUNITY_ID,
  type CommunityLink,
  type NotificationPrefs,
  type UserProfile,
} from '../types/domain';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateOwnProfile: (patch: {
    displayName?: string;
    phone?: string;
    communityLink?: CommunityLink;
    acceptedTerms?: boolean;
    twoFactorEnabled?: boolean;
    notificationPrefs?: NotificationPrefs;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEFAULT_PREFS: NotificationPrefs = {
  reservas: true,
  transportes: true,
  aeroporto: true,
  servicos: true,
  comunidade: true,
  sistema: true,
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const isAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      (firebaseUser.email === ADMIN_BOOTSTRAP_EMAIL ||
        profile?.roles?.includes('admin') ||
        profile?.roles?.includes('superadmin')),
  );

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      const ref = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else if (user.emailVerified && user.email) {
          const nowIso = new Date().toISOString();
          const initial: UserProfile = {
            uid: user.uid,
            communityId: DEFAULT_COMMUNITY_ID,
            displayName: (user.displayName || user.email.split('@')[0] || 'Morador').slice(0, 120),
            email: user.email,
            phone: '',
            photoURL: user.photoURL || '',
            communityLink: 'morador',
            roles: ['morador'],
            status: 'ativo',
            acceptedTerms: true,
            twoFactorEnabled: false,
            notificationPrefs: DEFAULT_PREFS,
            createdAtIso: nowIso,
            updatedAtIso: nowIso,
          };
          await setDoc(ref, initial);
          setProfile(initial);
        }
      } catch (err) {
        console.error('Erro ao carregar perfil:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    clearPrivateOfflineData();
    await signOut(auth);
    setProfile(null);
  };

  const updateOwnProfile: AuthContextValue['updateOwnProfile'] = async (patch) => {
    if (!firebaseUser || !profile) return;
    const nowIso = new Date().toISOString();
    const nextPatch = {
      ...patch,
      updatedAtIso: nowIso,
    };
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), nextPatch);
      setProfile((prev) => (prev ? { ...prev, ...nextPatch } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        isAdmin,
        signInWithGoogle,
        logout,
        updateOwnProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
