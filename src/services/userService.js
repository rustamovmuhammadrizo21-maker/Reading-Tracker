import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebase";
import { getTodayStr } from "../utils/dateUtils";

/**
 * Default statistics structure for a new user account.
 */
export const DEFAULT_USER_STATS = {
  totalBooks: 0,
  currentlyReading: 0,
  completedBooks: 0,
  totalPagesRead: 0,
  totalMinutesRead: 0,
  currentStreak: 0,
  longestStreak: 0,
  totalActiveDays: 0,
  lastReadDate: null
};

/**
 * Default reading preferences for a new user account.
 */
export const DEFAULT_USER_PREFERENCES = {
  dailyPageGoal: 30,
  weeklyPageGoal: 210,
  monthlyPageGoal: 900,
  yearlyBookGoal: 20,
  favoriteGenre: "General"
};

/**
 * Ensures a Firestore document exists for the authenticated user under `users/{uid}`.
 * Preserves existing stats and preferences if the document already exists.
 */
export async function ensureUserDocument(firebaseUser, additionalData = {}) {
  if (!firebaseUser?.uid) return null;

  const userRef = doc(db, "users", firebaseUser.uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    const newProfile = {
      uid: firebaseUser.uid,
      email: firebaseUser.email || "",
      displayName:
        additionalData.displayName ||
        firebaseUser.displayName ||
        (firebaseUser.email ? firebaseUser.email.split("@")[0] : "Reader"),
      photoURL: firebaseUser.photoURL || "",
      bio: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      joinedDateStr: getTodayStr(),
      stats: { ...DEFAULT_USER_STATS },
      preferences: { ...DEFAULT_USER_PREFERENCES }
    };

    await setDoc(userRef, newProfile);
    return newProfile;
  }

  const existingData = snapshot.data();
  const mergedProfile = {
    ...existingData,
    stats: { ...DEFAULT_USER_STATS, ...(existingData.stats || {}) },
    preferences: { ...DEFAULT_USER_PREFERENCES, ...(existingData.preferences || {}) }
  };

  return mergedProfile;
}

/**
 * Fetches the user profile document from Firestore.
 */
export async function getUserProfile(uid) {
  if (!uid) return null;
  const userRef = doc(db, "users", uid);
  const snapshot = await getDoc(userRef);
  if (!snapshot.exists()) return null;

  const data = snapshot.data();
  return {
    ...data,
    stats: { ...DEFAULT_USER_STATS, ...(data.stats || {}) },
    preferences: { ...DEFAULT_USER_PREFERENCES, ...(data.preferences || {}) }
  };
}

/**
 * Updates user profile fields or reading preferences in Firestore.
 */
export async function updateUserProfileData(uid, updates) {
  if (!uid) throw new Error("User ID is required.");
  const userRef = doc(db, "users", uid);
  await updateDoc(userRef, {
    ...updates,
    updatedAt: serverTimestamp()
  });
  return await getUserProfile(uid);
}

/**
 * Converts Firebase Authentication error codes into clean, user-friendly messages.
 */
export function formatAuthError(error) {
  const code = error?.code || "";
  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    case "auth/user-not-found":
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Invalid email or password. Please check your credentials and try again.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/weak-password":
      return "Password is too weak. Please use at least 6 characters.";
    case "auth/popup-closed-by-user":
      return "Google sign-in window was closed before completing authentication.";
    case "auth/network-request-failed":
      return "Network error. Please check your internet connection.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    default:
      return error?.message || "An unexpected authentication error occurred.";
  }
}