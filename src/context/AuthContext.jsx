import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  updatePassword,
  onAuthStateChanged
} from "firebase/auth";
import { auth, googleProvider } from "../config/firebase";
import {
  ensureUserDocument,
  getUserProfile,
  updateUserProfileData
} from "../services/userService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  // While true, register() is creating the profile, so the auth listener must not
  // create one first (it would not know the chosen name yet).
  const registeringRef = useRef(false);

  const refreshProfile = useCallback(async (uid) => {
    const targetUid = uid || user?.uid;
    if (!targetUid) return null;
    try {
      const profile = await getUserProfile(targetUid);
      setUserProfile(profile);
      return profile;
    } catch (error) {
      console.error("Error refreshing user profile:", error);
      return null;
    }
  }, [user?.uid]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          setUser(firebaseUser);
          if (registeringRef.current) return;
          const profile = await ensureUserDocument(firebaseUser);
          setUserProfile(profile);
        } else {
          setUser(null);
          setUserProfile(null);
        }
      } catch (error) {
        console.error("Failed to initialize user session:", error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Register with Email, Password, and Display Name
  const register = async (email, password, displayName) => {
    const cleanName = (displayName || "").trim() || "Reader";
    registeringRef.current = true;
    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(credential.user, { displayName: cleanName });
      const profile = await ensureUserDocument(credential.user, { displayName: cleanName });
      setUserProfile(profile);
      return credential.user;
    } finally {
      registeringRef.current = false;
    }
  };

  // Sign In with Email and Password
  const login = async (email, password) => {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const profile = await ensureUserDocument(credential.user);
    setUserProfile(profile);
    return credential.user;
  };

  // Sign In with Google OAuth Popup
  const loginWithGoogle = async () => {
    const credential = await signInWithPopup(auth, googleProvider);
    const profile = await ensureUserDocument(credential.user);
    setUserProfile(profile);
    return credential.user;
  };

  // Send Password Reset Email
  const resetPassword = async (email) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  // Update User Profile (Display Name, Photo URL, Bio, Preferences)
  const updateProfileInfo = async (updates) => {
    if (!user) throw new Error("No authenticated user.");
    if (updates.displayName !== undefined || updates.photoURL !== undefined) {
      await updateProfile(auth.currentUser, {
        displayName: updates.displayName ?? user.displayName,
        photoURL: updates.photoURL ?? user.photoURL
      });
    }
    const updatedDoc = await updateUserProfileData(user.uid, updates);
    setUserProfile(updatedDoc);
    return updatedDoc;
  };

  // Change Password for authenticated user
  const changeUserPassword = async (newPassword) => {
    if (!auth.currentUser) throw new Error("No authenticated user.");
    await updatePassword(auth.currentUser, newPassword);
  };

  // Logout
  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setUserProfile(null);
  };

  const value = {
    user,
    userProfile,
    loading,
    register,
    login,
    loginWithGoogle,
    resetPassword,
    updateProfileInfo,
    changeUserPassword,
    refreshProfile,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}