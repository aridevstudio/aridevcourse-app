import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { ADMIN_EMAIL, auth, isCurrentUserAdmin } from "./firebaseDb";

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope("https://www.googleapis.com/auth/userinfo.email");
googleProvider.addScope("https://www.googleapis.com/auth/userinfo.profile");
googleProvider.setCustomParameters({ prompt: "select_account" });

export interface GoogleAuthResult {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  emailVerified: boolean;
  accessToken: string;
}

/**
 * Initiates client-side Google Sign-In popup using Firebase Authentication.
 */
export async function signInWithGooglePopup(): Promise<GoogleAuthResult> {
  const result = await signInWithPopup(auth, googleProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const user = result.user;
  return {
    uid: user.uid,
    email: (user.email ?? "").trim().toLowerCase(),
    displayName: (user.displayName ?? "").trim() || "Siswa Tekunara",
    photoURL: user.photoURL ?? "",
    emailVerified: Boolean(user.emailVerified),
    accessToken: credential?.accessToken ?? user.uid,
  };
}

/**
 * Signs in an administrator via Google Sign-In and verifies admin authority.
 */
export async function signInAdminWithGoogle(): Promise<{
  uid: string;
  email: string;
  label: string;
}> {
  const res = await signInWithGooglePopup();
  const allowed = await isCurrentUserAdmin();
  if (!allowed) {
    await signOutFirebaseClient();
    throw new Error(
      `Akun ${res.email || "(tanpa email)"} tidak memiliki hak akses admin. Gunakan akun ${ADMIN_EMAIL} atau akun admin yang terdaftar.`
    );
  }
  return {
    uid: res.uid,
    email: res.email,
    label: res.displayName || res.email,
  };
}

export function subscribeFirebaseAuth(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signOutFirebaseClient(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // Ignore Firebase sign-out errors while clearing local session state
  }
}
