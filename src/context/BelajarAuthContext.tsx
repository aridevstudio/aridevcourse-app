import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  logoutBelajarStudent,
  syncGoogleStudentToFirestore,
  type BelajarStudent,
} from "../lib/belajarApi";
import { signOutFirebaseClient, subscribeFirebaseAuth } from "../lib/firebaseAuth";

interface BelajarAuthContextValue {
  token: string | null;
  student: BelajarStudent | null;
  authReady: boolean;
  setSession: (token: string, student: BelajarStudent) => void;
  updateStudent: (student: BelajarStudent) => void;
  clearSession: () => void;
  logout: () => Promise<void>;
}

const BelajarAuthContext = createContext<BelajarAuthContextValue>({
  token: null,
  student: null,
  authReady: false,
  setSession: () => {},
  updateStudent: () => {},
  clearSession: () => {},
  logout: async () => {},
});

/**
 * Syncs student authentication state with Firebase Auth and Firestore profile.
 */
export function BelajarAuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [student, setStudent] = useState<BelajarStudent | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeFirebaseAuth(async (user) => {
      if (!active) return;
      if (!user || !user.email || !user.emailVerified) {
        setToken(null);
        setStudent(null);
        setAuthReady(true);
        return;
      }
      try {
        const res = await syncGoogleStudentToFirestore({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || "Siswa Tekunara",
          photoURL: user.photoURL || "",
        });
        if (!active) return;
        setToken(res.token);
        setStudent(res.student);
      } catch {
        if (!active) return;
        setToken(null);
        setStudent(null);
      } finally {
        if (active) setAuthReady(true);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const setSession = useCallback((nextToken: string, nextStudent: BelajarStudent) => {
    setToken(nextToken);
    setStudent(nextStudent);
  }, []);

  const updateStudent = useCallback((nextStudent: BelajarStudent) => {
    setStudent(nextStudent);
  }, []);

  const clearSession = useCallback(() => {
    setToken(null);
    setStudent(null);
  }, []);

  const logout = useCallback(async () => {
    if (token) {
      try {
        await logoutBelajarStudent(token);
      } catch {
        // Ignore network errors while clearing session
      }
    }
    await signOutFirebaseClient();
    clearSession();
  }, [token, clearSession]);

  const value = useMemo<BelajarAuthContextValue>(
    () => ({ token, student, authReady, setSession, updateStudent, clearSession, logout }),
    [token, student, authReady, setSession, updateStudent, clearSession, logout]
  );

  return (
    <BelajarAuthContext.Provider value={value}>{children}</BelajarAuthContext.Provider>
  );
}

export function useBelajarAuth() {
  return useContext(BelajarAuthContext);
}
