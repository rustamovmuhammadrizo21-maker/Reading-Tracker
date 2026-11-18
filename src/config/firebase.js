import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyDJeZsww2JIBQgXRiEJjkGko3bwXpAsTVE",
  authDomain: "reading-tracker-d387c.firebaseapp.com",
  projectId: "reading-tracker-d387c",
  storageBucket: "reading-tracker-d387c.firebasestorage.app",
  messagingSenderId: "811592066956",
  appId: "1:811592066956:web:2c57566c6765a0bafbd8a9",
  measurementId: "G-BGFXTG045X"
};

// Initialize Firebase App
export const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication
export const auth = getAuth(app);

// Configure Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account"
});

// Initialize Cloud Firestore Database
export const db = getFirestore(app);

// Safely Initialize Firebase Analytics (only in supported browser environments)
export let analytics = null;
isSupported()
  .then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  })
  .catch(() => {
    // Ignore analytics initialization errors in restricted browsers
  });