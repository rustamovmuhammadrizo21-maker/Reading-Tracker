import { useState } from "react";
import { Navigate } from "react-router-dom";
import {
  BookOpen,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Flame,
  BarChart3,
  Calendar
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatAuthError } from "../services/userService";

export default function AuthPage() {
  const { user, login, register, loginWithGoogle, resetPassword } = useAuth();

  // Modes: "login" | "register" | "reset"
  const [mode, setMode] = useState("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const switchMode = (newMode) => {
    setMode(newMode);
    setErrorMsg("");
    setSuccessMsg("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg("Please enter your email address.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "reset") {
        await resetPassword(trimmedEmail);
        setSuccessMsg("Password reset link has been sent to your email inbox.");
      } else if (mode === "register") {
        if (!displayName.trim()) {
          setErrorMsg("Please enter your full name or username.");
          setSubmitting(false);
          return;
        }
        if (password.length < 6) {
          setErrorMsg("Password must be at least 6 characters long.");
          setSubmitting(false);
          return;
        }
        if (password !== confirmPassword) {
          setErrorMsg("Passwords do not match.");
          setSubmitting(false);
          return;
        }
        await register(trimmedEmail, password, displayName);
      } else {
        await login(trimmedEmail, password);
      }
    } catch (error) {
      setErrorMsg(formatAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (error) {
      setErrorMsg(formatAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={styles.pageWrapper}>
      {/* Ambient Background Glows */}
      <div style={styles.ambientTop} />
      <div style={styles.ambientBottom} />

      <div style={styles.authContainer}>
        {/* Left Showcase Panel */}
        <div style={styles.showcasePanel}>
          <div style={styles.brandRow}>
            <div style={styles.logoBox}>
              <BookOpen size={24} color="#080813" />
            </div>
            <div>
              <div style={styles.brandName}>Reading Tracker</div>
              <div style={styles.brandTag}>PERSONAL READING ANALYTICS</div>
            </div>
          </div>

          <div style={styles.heroContent}>
            <div style={styles.pillBadge}>
              <Sparkles size={14} color="#A0BDDB" />
              <span>Designed for Mindful Readers</span>
            </div>
            <h1 style={styles.heroTitle}>
              Build lasting reading habits with clarity and precision.
            </h1>
            <p style={styles.heroDescription}>
              Organize your personal library, log daily reading sessions, maintain your reading streak, and visualize your progress through interactive analytics.
            </p>

            <div style={styles.featureList}>
              <div style={styles.featureItem}>
                <div style={styles.featureIcon}>
                  <Flame size={18} color="#A0BDDB" />
                </div>
                <div>
                  <div style={styles.featureTitle}>Timezone-Safe Streak Engine</div>
                  <div style={styles.featureSub}>Track consecutive reading days without losing progress.</div>
                </div>
              </div>

              <div style={styles.featureItem}>
                <div style={styles.featureIcon}>
                  <Calendar size={18} color="#A0BDDB" />
                </div>
                <div>
                  <div style={styles.featureTitle}>Interactive Reading Calendar</div>
                  <div style={styles.featureSub}>Inspect daily page counts, session durations, and history.</div>
                </div>
              </div>

              <div style={styles.featureItem}>
                <div style={styles.featureIcon}>
                  <BarChart3 size={18} color="#A0BDDB" />
                </div>
                <div>
                  <div style={styles.featureTitle}>Deep Performance Analytics</div>
                  <div style={styles.featureSub}>Measure reading velocity, goals, and milestone achievements.</div>
                </div>
              </div>
            </div>
          </div>

          <div style={styles.showcaseFooter}>
            <span>Cloud-Synced • Private Library • Real-Time Analytics</span>
          </div>
        </div>

        {/* Right Glass Form Card */}
        <div style={styles.formCard}>
          <div style={styles.formHeader}>
            <h2 style={styles.formTitle}>
              {mode === "login" && "Welcome back"}
              {mode === "register" && "Create your account"}
              {mode === "reset" && "Reset your password"}
            </h2>
            <p style={styles.formSubtitle}>
              {mode === "login" && "Sign in to access your personal library and reading analytics."}
              {mode === "register" && "Start tracking your books, reading sessions, and goals today."}
              {mode === "reset" && "Enter your email and we will send you a password recovery link."}
            </p>
          </div>

          {errorMsg && (
            <div style={styles.errorAlert}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div style={styles.successAlert}>
              <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={styles.form}>
            {mode === "register" && (
              <div style={styles.inputGroup}>
                <label style={styles.label}>Full Name</label>
                <div style={styles.inputWrapper}>
                  <User size={18} color="#94A3B8" style={styles.inputIcon} />
                  <input
                    type="text"
                    placeholder="Muhammadrizo Rustamov"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    style={styles.input}
                    required
                  />
                </div>
              </div>
            )}

            <div style={styles.inputGroup}>
              <label style={styles.label}>Email Address</label>
              <div style={styles.inputWrapper}>
                <Mail size={18} color="#94A3B8" style={styles.inputIcon} />
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={styles.input}
                  required
                />
              </div>
            </div>

            {mode !== "reset" && (
              <div style={styles.inputGroup}>
                <div style={styles.labelRow}>
                  <label style={styles.label}>Password</label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => switchMode("reset")}
                      style={styles.linkButton}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div style={styles.inputWrapper}>
                  <Lock size={18} color="#94A3B8" style={styles.inputIcon} />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ ...styles.input, paddingRight: "42px" }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={styles.eyeButton}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={17} color="#94A3B8" /> : <Eye size={17} color="#94A3B8" />}
                  </button>
                </div>
              </div>
            )}

            {mode === "register" && (
              <div style={styles.inputGroup}>
                <label style={styles.label}>Confirm Password</label>
                <div style={styles.inputWrapper}>
                  <Lock size={18} color="#94A3B8" style={styles.inputIcon} />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    style={styles.input}
                    required
                  />
                </div>
              </div>
            )}

            <button type="submit" disabled={submitting} style={styles.primaryButton}>
              <span>
                {submitting
                  ? "Please wait..."
                  : mode === "login"
                  ? "Sign In"
                  : mode === "register"
                  ? "Create Account"
                  : "Send Reset Link"}
              </span>
              {!submitting && <ArrowRight size={18} />}
            </button>
          </form>

          {mode !== "reset" && (
            <>
              <div style={styles.divider}>
                <div style={styles.dividerLine} />
                <span style={styles.dividerText}>or continue with</span>
                <div style={styles.dividerLine} />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={submitting}
                style={styles.googleButton}
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.4 7.4 24 12 24z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </>
          )}

          <div style={styles.switchFooter}>
            {mode === "login" && (
              <span>
                Don&apos;t have an account?{" "}
                <button type="button" onClick={() => switchMode("register")} style={styles.switchBtn}>
                  Create account
                </button>
              </span>
            )}
            {mode === "register" && (
              <span>
                Already have an account?{" "}
                <button type="button" onClick={() => switchMode("login")} style={styles.switchBtn}>
                  Sign in
                </button>
              </span>
            )}
            {mode === "reset" && (
              <span>
                Remembered your password?{" "}
                <button type="button" onClick={() => switchMode("login")} style={styles.switchBtn}>
                  Back to sign in
                </button>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  pageWrapper: {
    minHeight: "100vh",
    backgroundColor: "#080813",
    color: "#FFFFFF",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    position: "relative",
    overflow: "hidden",
    fontFamily: "'Inter', sans-serif"
  },
  ambientTop: {
    position: "fixed",
    top: "-15%",
    left: "-10%",
    width: "520px",
    height: "520px",
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(160, 189, 219, 0.16) 0%, transparent 70%)",
    pointerEvents: "none",
    zIndex: 0
  },
  ambientBottom: {
    position: "fixed",
    bottom: "-15%",
    right: "-10%",
    width: "560px",
    height: "560px",
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(160, 189, 219, 0.12) 0%, transparent 70%)",
    pointerEvents: "none",
    zIndex: 0
  },
  authContainer: {
    width: "100%",
    maxWidth: "1080px",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
    backgroundColor: "rgba(20, 20, 20, 0.65)",
    backdropFilter: "blur(24px)",
    WebkitBackdropFilter: "blur(24px)",
    border: "1px solid rgba(255, 255, 255, 0.08)",
    borderRadius: "28px",
    boxShadow: "0 24px 64px rgba(0, 0, 0, 0.65)",
    overflow: "hidden",
    position: "relative",
    zIndex: 1
  },
  showcasePanel: {
    padding: "44px",
    background: "linear-gradient(160deg, rgba(160, 189, 219, 0.12) 0%, rgba(8, 8, 19, 0.75) 100%)",
    borderRight: "1px solid rgba(255, 255, 255, 0.06)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gap: "32px"
  },
  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: "14px"
  },
  logoBox: {
    width: "44px",
    height: "44px",
    borderRadius: "12px",
    backgroundColor: "#A0BDDB",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 8px 24px rgba(160, 189, 219, 0.3)"
  },
  brandName: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: "1.25rem",
    fontWeight: 700,
    color: "#FFFFFF",
    letterSpacing: "-0.02em"
  },
  brandTag: {
    fontSize: "0.7rem",
    color: "#A0BDDB",
    letterSpacing: "0.14em",
    fontWeight: 600,
    marginTop: "2px"
  },
  heroContent: {
    display: "flex",
    flexDirection: "column",
    gap: "20px"
  },
  pillBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    alignSelf: "flex-start",
    padding: "6px 12px",
    borderRadius: "999px",
    backgroundColor: "rgba(160, 189, 219, 0.1)",
    border: "1px solid rgba(160, 189, 219, 0.25)",
    color: "#A0BDDB",
    fontSize: "0.78rem",
    fontWeight: 500
  },
  heroTitle: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: "2rem",
    fontWeight: 700,
    lineHeight: 1.25,
    color: "#FFFFFF",
    letterSpacing: "-0.02em",
    margin: 0
  },
  heroDescription: {
    fontSize: "0.94rem",
    lineHeight: 1.6,
    color: "#94A3B8",
    margin: 0
  },
  featureList: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    marginTop: "8px"
  },
  featureItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: "14px"
  },
  featureIcon: {
    width: "36px",
    height: "36px",
    borderRadius: "10px",
    backgroundColor: "rgba(160, 189, 219, 0.1)",
    border: "1px solid rgba(160, 189, 219, 0.2)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0
  },
  featureTitle: {
    fontSize: "0.9rem",
    fontWeight: 600,
    color: "#FFFFFF"
  },
  featureSub: {
    fontSize: "0.82rem",
    color: "#94A3B8",
    marginTop: "2px"
  },
  showcaseFooter: {
    fontSize: "0.78rem",
    color: "#64748B",
    letterSpacing: "0.02em"
  },
  formCard: {
    padding: "44px",
    backgroundColor: "rgba(20, 20, 20, 0.55)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center"
  },
  formHeader: {
    marginBottom: "24px"
  },
  formTitle: {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: "1.65rem",
    fontWeight: 700,
    color: "#FFFFFF",
    margin: "0 0 8px 0"
  },
  formSubtitle: {
    fontSize: "0.9rem",
    color: "#94A3B8",
    lineHeight: 1.5,
    margin: 0
  },
  errorAlert: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "12px 14px",
    borderRadius: "12px",
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    border: "1px solid rgba(239, 68, 68, 0.3)",
    color: "#FCA5A5",
    fontSize: "0.86rem",
    marginBottom: "18px"
  },
  successAlert: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "12px 14px",
    borderRadius: "12px",
    backgroundColor: "rgba(34, 197, 94, 0.12)",
    border: "1px solid rgba(34, 197, 94, 0.3)",
    color: "#86EFAC",
    fontSize: "0.86rem",
    marginBottom: "18px"
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "16px"
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "7px"
  },
  labelRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  },
  label: {
    fontSize: "0.83rem",
    fontWeight: 500,
    color: "#CBD5E1"
  },
  linkButton: {
    background: "none",
    border: "none",
    color: "#A0BDDB",
    fontSize: "0.8rem",
    cursor: "pointer",
    padding: 0
  },
  inputWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center"
  },
  inputIcon: {
    position: "absolute",
    left: "14px",
    pointerEvents: "none"
  },
  input: {
    width: "100%",
    padding: "12px 14px 12px 42px",
    backgroundColor: "rgba(8, 8, 19, 0.75)",
    border: "1px solid rgba(255, 255, 255, 0.1)",
    borderRadius: "12px",
    color: "#FFFFFF",
    fontSize: "0.93rem",
    outline: "none",
    transition: "border-color 0.2s ease"
  },
  eyeButton: {
    position: "absolute",
    right: "12px",
    background: "none",
    border: "none",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "4px"
  },
  primaryButton: {
    marginTop: "6px",
    padding: "13px 18px",
    borderRadius: "12px",
    border: "none",
    backgroundColor: "#A0BDDB",
    color: "#080813",
    fontWeight: 700,
    fontSize: "0.95rem",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    boxShadow: "0 8px 24px rgba(160, 189, 219, 0.25)",
    transition: "transform 0.15s ease, opacity 0.15s ease"
  },
  divider: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    margin: "20px 0"
  },
  dividerLine: {
    flex: 1,
    height: "1px",
    backgroundColor: "rgba(255, 255, 255, 0.08)"
  },
  dividerText: {
    fontSize: "0.78rem",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: "0.06em"
  },
  googleButton: {
    width: "100%",
    padding: "12px 16px",
    borderRadius: "12px",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    border: "1px solid rgba(255, 255, 255, 0.12)",
    color: "#FFFFFF",
    fontSize: "0.92rem",
    fontWeight: 600,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px"
  },
  switchFooter: {
    marginTop: "24px",
    textAlign: "center",
    fontSize: "0.88rem",
    color: "#94A3B8"
  },
  switchBtn: {
    background: "none",
    border: "none",
    color: "#A0BDDB",
    fontWeight: 600,
    cursor: "pointer",
    padding: 0,
    fontSize: "0.88rem"
  }
};