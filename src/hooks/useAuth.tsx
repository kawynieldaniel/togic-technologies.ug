import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  AdminRecord,
  BOOTSTRAP_ADMIN_EMAIL,
  EmployeeInvite,
  EmployeeRecord,
  UserProfile,
  UserRole,
} from '../types';
import { auth, db, googleProvider, isFirestoreOfflineError } from '../services/firebase';

interface AuthContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  role: UserRole;
  userProfile: UserProfile | null;
  adminRecord: AdminRecord | null;
  employeeRecord: EmployeeRecord | null;
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<UserRole>('customer');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [adminRecord, setAdminRecord] = useState<AdminRecord | null>(null);
  const [employeeRecord, setEmployeeRecord] = useState<EmployeeRecord | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const needsContextRetryRef = useRef(false);

  const resolveUserContext = async (user: User | null) => {
    if (!user) {
      needsContextRetryRef.current = false;
      setRole('customer');
      setUserProfile(null);
      setAdminRecord(null);
      setEmployeeRecord(null);
      return;
    }

    const email = (user.email || '').toLowerCase();

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      needsContextRetryRef.current = true;
      if (email === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified) {
        setRole('super_admin');
      }
      return;
    }

    try {
      // 1. Check Admin status or claim admin invite / bootstrap admin
      const adminRef = doc(db, 'admins', user.uid);
      const adminSnap = await getDoc(adminRef);

      if (adminSnap.exists() && (adminSnap.data() as AdminRecord).active) {
        const rec = adminSnap.data() as AdminRecord;
        setAdminRecord(rec);
        setRole(rec.role === 'super_admin' ? 'super_admin' : 'admin');
      } else if (email === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified) {
        const safeName =
          user.displayName && user.displayName.trim().length >= 2
            ? user.displayName.trim()
            : 'TOGIC Super Admin';
        const bootstrapAdmin: AdminRecord = {
          uid: user.uid,
          email,
          fullName: safeName,
          role: 'super_admin',
          active: true,
        };
        await setDoc(adminRef, {
          ...bootstrapAdmin,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setAdminRecord(bootstrapAdmin);
        setRole('super_admin');
      } else if (email && user.emailVerified) {
        const admInviteRef = doc(db, 'adminInvites', email);
        const admInviteSnap = await getDoc(admInviteRef);
        if (admInviteSnap.exists()) {
          const inviteData = admInviteSnap.data() as { fullName: string };
          const safeAdminName =
            inviteData.fullName && inviteData.fullName.trim().length >= 2
              ? inviteData.fullName.trim()
              : user.displayName && user.displayName.trim().length >= 2
              ? user.displayName.trim()
              : 'TOGIC Admin';
          const claimedAdmin: AdminRecord = {
            uid: user.uid,
            email,
            fullName: safeAdminName,
            role: 'admin',
            active: true,
          };
          await setDoc(adminRef, {
            ...claimedAdmin,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await deleteDoc(admInviteRef);
          setAdminRecord(claimedAdmin);
          setRole('admin');
        } else {
          setAdminRecord(null);
        }
      }

      // 2. Check Employee status or claim employee invite (if not already resolved as admin)
      const empRef = doc(db, 'employees', user.uid);
      const empSnap = await getDoc(empRef);
      if (empSnap.exists() && (empSnap.data() as EmployeeRecord).active) {
        const emp = empSnap.data() as EmployeeRecord;
        setEmployeeRecord(emp);
        setRole((prev) => (prev === 'admin' || prev === 'super_admin' ? prev : 'employee'));
      } else if (email && user.emailVerified) {
        const empInviteRef = doc(db, 'employeeInvites', email);
        const empInviteSnap = await getDoc(empInviteRef);
        if (empInviteSnap.exists()) {
          const inv = empInviteSnap.data() as EmployeeInvite;
          if (inv.active) {
            const safeEmpName =
              inv.fullName && inv.fullName.trim().length >= 2
                ? inv.fullName.trim()
                : user.displayName && user.displayName.trim().length >= 2
                ? user.displayName.trim()
                : 'TOGIC Staff';
            const claimedEmp: EmployeeRecord = {
              uid: user.uid,
              email,
              fullName: safeEmpName,
              phone: inv.phone,
              department: inv.department,
              role: inv.role,
              active: true,
            };
            await setDoc(empRef, {
              ...claimedEmp,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await deleteDoc(empInviteRef);
            setEmployeeRecord(claimedEmp);
            setRole((prev) => (prev === 'admin' || prev === 'super_admin' ? prev : 'employee'));
          }
        } else {
          setEmployeeRecord(null);
        }
      }

      // 3. Load customer profile if exists
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      if (userSnap.exists()) {
        setUserProfile(userSnap.data() as UserProfile);
      } else {
        setUserProfile(null);
      }
      needsContextRetryRef.current = false;
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        needsContextRetryRef.current = true;
        if (email === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified) {
          setRole('super_admin');
        }
        console.warn('Firestore offline while resolving auth context; will sync automatically when reconnected.');
      } else {
        console.error('Error resolving auth context:', err);
      }
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await resolveUserContext(user);
      setAuthReady(true);
    });

    const handleOnline = () => {
      if (needsContextRetryRef.current && auth.currentUser) {
        void resolveUserContext(auth.currentUser);
      }
    };
    window.addEventListener('online', handleOnline);

    return () => {
      unsub();
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Google sign-in popup was closed. Please click Sign In again to continue.');
      } else {
        const msg = err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
        setAuthError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setRole('customer');
    setUserProfile(null);
    setAdminRecord(null);
    setEmployeeRecord(null);
  };

  const refreshProfile = async () => {
    await resolveUserContext(auth.currentUser);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        authReady,
        role,
        userProfile,
        adminRecord,
        employeeRecord,
        authError,
        signingIn,
        signInWithGoogle,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
