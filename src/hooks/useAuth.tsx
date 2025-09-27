import { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut as fbSignOut, type User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/integrations/firebase/client';

interface UserProfile {
  id: string;
  role: string;
  student_id?: string;
}

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    profile: null,
    loading: true,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAuthState({ user: null, profile: null, loading: false });
        return;
      }
      try {
        const profileRef = doc(db, 'profiles', user.uid);
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          const profile = { id: user.uid, ...(snap.data() as any) } as UserProfile;
          setAuthState({ user, profile, loading: false });
        } else {
          // Create a default profile if missing (fallback role: student)
          try {
            await setDoc(profileRef, { role: 'student', createdAt: Date.now() }, { merge: true } as any);
            setAuthState({ user, profile: { id: user.uid, role: 'student' }, loading: false });
          } catch (createErr) {
            console.error('Profile create error:', createErr);
            // Allow UI to render with a temporary in-memory profile
            setAuthState({ user, profile: { id: user.uid, role: 'student' }, loading: false });
          }
        }
      } catch (err: any) {
        console.error('Profile fetch error:', err);
        // If rules block reads, render UI with a temporary in-memory profile
        setAuthState({ user, profile: { id: user.uid, role: 'student' }, loading: false });
      }
    });

    return () => unsubscribe();
  }, []);

  const signOut = async () => {
    try {
      await fbSignOut(auth);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return {
    user: authState.user,
    session: null as any, // kept for backward compatibility with call sites
    profile: authState.profile,
    loading: authState.loading,
    signOut,
  };
};
