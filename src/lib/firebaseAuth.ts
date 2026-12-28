import { getApps, initializeApp } from "firebase/app";
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope("https://www.googleapis.com/auth/userinfo.email");
googleProvider.addScope("https://www.googleapis.com/auth/userinfo.profile");
googleProvider.setCustomParameters({ prompt: "select_account" });

/**
 * Initiates client-side Google Sign-In popup and returns the OAuth access token
 * strictly in memory (never written to localStorage/sessionStorage).
 */
export async function signInWithGooglePopup(): Promise<{
  accessToken: string;
}> {
  const result = await signInWithPopup(auth, googleProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error("Gagal memperoleh token akses dari akun Google.");
  }
  return { accessToken: credential.accessToken };
}

export async function signOutFirebaseClient(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // Ignore Firebase sign-out errors while clearing local session state
  }
}
