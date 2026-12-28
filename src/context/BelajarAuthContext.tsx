import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { logoutBelajarStudent, type BelajarStudent } from "../lib/belajarApi";
import { signOutFirebaseClient } from "../lib/firebaseAuth";

interface BelajarAuthContextValue {
  token: string | null;
  student: BelajarStudent | null;
  setSession: (token: string, student: BelajarStudent) => void;
  updateStudent: (student: BelajarStudent) => void;
  clearSession: () => void;
  logout: () => Promise<void>;
}

const BelajarAuthContext = createContext<BelajarAuthContextValue>({
  token: null,
  student: null,
  setSession: () => {},
  updateStudent: () => {},
  clearSession: () => {},
  logout: async () => {},
});

/**
 * Keeps student Bearer token strictly in React memory (never localStorage/sessionStorage).
 */
export function BelajarAuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [student, setStudent] = useState<BelajarStudent | null>(null);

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
    () => ({ token, student, setSession, updateStudent, clearSession, logout }),
    [token, student, setSession, updateStudent, clearSession, logout]
  );

  return (
    <BelajarAuthContext.Provider value={value}>{children}</BelajarAuthContext.Provider>
  );
}

export function useBelajarAuth() {
  return useContext(BelajarAuthContext);
}
