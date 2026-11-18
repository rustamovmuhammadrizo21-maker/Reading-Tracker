import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Camera,
  Sliders,
  Lock,
  ShieldCheck,
  Download,
  LogOut,
  BookOpen,
  CheckCircle2,
  FileText,
  Clock,
  Flame,
  Trophy,
  Save,
  KeyRound,
  Crown
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useReading } from "../context/ReadingContext";
import { useToast } from "../context/ToastContext";
import { BOOK_GENRES } from "../services/bookService";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import InputField from "../components/ui/InputField";
import Skeleton from "../components/ui/Skeleton";
import { formatReadableDate, getTodayStr } from "../utils/dateUtils";

export default function ProfilePage() {
  const {
    user,
    userProfile,
    updateProfileInfo,
    changeUserPassword,
    resetPassword,
    logout
  } = useAuth();

  const {
    books,
    sessions,
    goals,
    achievements,
    masteryStatus,
    metrics,
    preferences,
    loadingData
  } = useReading();

  const { showToast } = useToast();
  const navigate = useNavigate();

  // 1. Personal Profile Form State
  const [displayName, setDisplayName] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [bio, setBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // 2. Reading Preferences Form State
  const [favoriteGenre, setFavoriteGenre] = useState("Fiction");
  const [dailyPageGoal, setDailyPageGoal] = useState("30");
  const [weeklyPageGoal, setWeeklyPageGoal] = useState("210");
  const [monthlyPageGoal, setMonthlyPageGoal] = useState("900");
  const [yearlyBookGoal, setYearlyBookGoal] = useState("20");
  const [savingPrefs, setSavingPrefs] = useState(false);

  // 3. Password Management State
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [sendingResetEmail, setSendingResetEmail] = useState(false);

  useEffect(() => {
    setDisplayName(
      userProfile?.displayName ||
        user?.displayName ||
        (user?.email ? user.email.split("@")[0] : "Reader")
    );
    setPhotoURL(userProfile?.photoURL || user?.photoURL || "");
    setBio(userProfile?.bio || "");
  }, [userProfile, user]);

  useEffect(() => {
    setFavoriteGenre(preferences?.favoriteGenre || "Fiction");
    setDailyPageGoal(String(preferences?.dailyPageGoal || 30));
    setWeeklyPageGoal(String(preferences?.weeklyPageGoal || 210));
    setMonthlyPageGoal(String(preferences?.monthlyPageGoal || 900));
    setYearlyBookGoal(String(preferences?.yearlyBookGoal || 20));
  }, [preferences]);

  const unlockedAchievementsCount = useMemo(
    () => achievements.filter((a) => a.isUnlocked).length,
    [achievements]
  );

  const initials = useMemo(() => {
    const clean = (displayName || "R").trim();
    const parts = clean.split(" ").filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }, [displayName]);

  const formatReadingHours = (totalMins) => {
    const mins = Number(totalMins) || 0;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  // Handler: Save Profile Identity
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast({
        title: "Validation Error",
        message: "Display name cannot be empty.",
        type: "error"
      });
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfileInfo({
        displayName: displayName.trim(),
        photoURL: photoURL.trim(),
        bio: bio.trim()
      });
      showToast({
        title: "Profile Updated",
        message: "Your personal profile information has been saved.",
        type: "success"
      });
    } catch (error) {
      showToast({
        title: "Update Failed",
        message: error.message || "Could not update profile details.",
        type: "error"
      });
    } finally {
      setSavingProfile(false);
    }
  };

  // Handler: Save Reading Preferences
  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const updatedPreferences = {
        favoriteGenre,
        dailyPageGoal: Math.max(1, parseInt(dailyPageGoal, 10) || 30),
        weeklyPageGoal: Math.max(1, parseInt(weeklyPageGoal, 10) || 210),
        monthlyPageGoal: Math.max(1, parseInt(monthlyPageGoal, 10) || 900),
        yearlyBookGoal: Math.max(1, parseInt(yearlyBookGoal, 10) || 20)
      };

      await updateProfileInfo({ preferences: updatedPreferences });
      showToast({
        title: "Preferences Saved",
        message: "Your reading preferences and habit targets are now active.",
        type: "success"
      });
    } catch (error) {
      showToast({
        title: "Save Failed",
        message: error.message || "Could not save reading preferences.",
        type: "error"
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  // Handler: Update Password
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast({
        title: "Weak Password",
        message: "New password must be at least 6 characters long.",
        type: "error"
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast({
        title: "Password Mismatch",
        message: "New password and confirmation do not match.",
        type: "error"
      });
      return;
    }

    setUpdatingPassword(true);
    try {
      await changeUserPassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      showToast({
        title: "Password Updated",
        message: "Your account password has been changed successfully.",
        type: "success"
      });
    } catch (error) {
      const msg =
        error?.code === "auth/requires-recent-login"
          ? "For security, Firebase requires a recent sign-in before changing your password. Use the 'Send Reset Link to Email' button below or sign in again."
          : error.message || "Could not update password.";
      showToast({
        title: "Security Verification Needed",
        message: msg,
        type: "error",
        duration: 6000
      });
    } finally {
      setUpdatingPassword(false);
    }
  };

  // Handler: Send Password Reset Email
  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    setSendingResetEmail(true);
    try {
      await resetPassword(user.email);
      showToast({
        title: "Password Reset Email Sent",
        message: `A password reset link was sent to ${user.email}.`,
        type: "info"
      });
    } catch (error) {
      showToast({
        title: "Failed to Send Email",
        message: error.message || "Could not send password reset email.",
        type: "error"
      });
    } finally {
      setSendingResetEmail(false);
    }
  };

  // Handler: Export User Data Backup as JSON
  const handleExportData = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      account: {
        uid: user?.uid,
        email: user?.email,
        displayName,
        bio,
        preferences
      },
      statistics: metrics,
      books,
      readingSessions: sessions,
      readingGoals: goals,
      achievements: achievements.filter((a) => a.isUnlocked)
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reading-tracker-backup-${getTodayStr()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast({
      title: "Backup Exported",
      message: "Your complete library and reading history JSON file has been downloaded.",
      type: "success"
    });
  };

  const handleSignOut = async () => {
    await logout();
    navigate("/auth");
  };

  if (loadingData) {
    return (
      <div>
        <div className="page-header">
          <Skeleton height="56px" width="280px" />
          <Skeleton height="44px" width="180px" />
        </div>
        <Skeleton height="160px" style={{ marginBottom: "24px" }} />
        <div className="grid-2col">
          <Skeleton height="420px" />
          <Skeleton height="420px" />
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile & Settings</h1>
          <p className="page-subtitle">
            Manage your personal identity, reading preferences, lifetime statistics, and account security
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Button variant="secondary" icon={Download} onClick={handleExportData}>
            Export Backup (.JSON)
          </Button>
          <Button variant="danger" icon={LogOut} onClick={handleSignOut}>
            Sign Out
          </Button>
        </div>
      </div>

      {/* 1. Executive User Profile Banner */}
      <GlassCard padding="28px" style={{ marginBottom: "24px" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "22px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap" }}>
            {/* Avatar Box */}
            <div
              style={{
                width: "84px",
                height: "84px",
                borderRadius: "22px",
                background:
                  "linear-gradient(145deg, rgba(160, 189, 219, 0.28) 0%, rgba(8, 8, 19, 0.9) 100%)",
                border: "2px solid rgba(160, 189, 219, 0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                boxShadow: "0 12px 30px rgba(0, 0, 0, 0.55)",
                flexShrink: 0
              }}
            >
              {photoURL ? (
                <img
                  src={photoURL}
                  alt={displayName}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <span
                  style={{
                    fontSize: "1.75rem",
                    fontWeight: 800,
                    color: "#A0BDDB",
                    fontFamily: "'Plus Jakarta Sans', sans-serif"
                  }}
                >
                  {initials}
                </span>
              )}
            </div>

            {/* Identity Details */}
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <h2 style={{ fontSize: "1.55rem", fontWeight: 700, color: "#FFFFFF" }}>
                  {displayName}
                </h2>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    padding: "4px 10px",
                    borderRadius: "99px",
                    background: "rgba(160, 189, 219, 0.14)",
                    border: "1px solid rgba(160, 189, 219, 0.35)",
                    color: "#A0BDDB",
                    fontSize: "0.75rem",
                    fontWeight: 700
                  }}
                >
                  <Crown size={13} />
                  <span>{masteryStatus?.title || "Initiate Reader"}</span>
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                  flexWrap: "wrap",
                  fontSize: "0.86rem",
                  color: "#94A3B8",
                  marginTop: "6px"
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <Mail size={14} color="#A0BDDB" />
                  {user?.email}
                </span>
                <span>•</span>
                <span>
                  Favorite Genre:{" "}
                  <strong style={{ color: "#CBD5E1" }}>{favoriteGenre}</strong>
                </span>
                {userProfile?.joinedDateStr && (
                  <>
                    <span>•</span>
                    <span>
                      Member since {formatReadableDate(userProfile.joinedDateStr, { shortMonth: true })}
                    </span>
                  </>
                )}
              </div>

              {bio && (
                <p
                  style={{
                    fontSize: "0.88rem",
                    color: "#CBD5E1",
                    marginTop: "10px",
                    maxWidth: "620px",
                    lineHeight: 1.5
                  }}
                >
                  {bio}
                </p>
              )}
            </div>
          </div>

          {/* Mastery XP Pill */}
          <div
            style={{
              padding: "14px 18px",
              borderRadius: "16px",
              background: "rgba(8, 8, 19, 0.65)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              textAlign: "right"
            }}
          >
            <div style={{ fontSize: "0.74rem", color: "#94A3B8", fontWeight: 600 }}>
              LIFETIME MASTERY XP
            </div>
            <div style={{ fontSize: "1.45rem", fontWeight: 700, color: "#A0BDDB", marginTop: "2px" }}>
              {masteryStatus?.earnedPoints?.toLocaleString() || 0} XP
            </div>
            <div style={{ fontSize: "0.76rem", color: "#64748B" }}>
              Tier {masteryStatus?.level || 1} Reader
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 2. Personal Reading Statistics Summary */}
      <div className="kpi-grid" style={{ marginBottom: "28px" }}>
        {[
          {
            label: "Total Books",
            value: metrics.totalBooks,
            sub: `${metrics.currentlyReading} currently reading`,
            icon: BookOpen
          },
          {
            label: "Completed Books",
            value: metrics.completedBooks,
            sub: `${metrics.yearlyCompletedBooks} finished this year`,
            icon: CheckCircle2
          },
          {
            label: "Total Pages Read",
            value: metrics.totalPagesRead.toLocaleString(),
            sub: "Verified lifetime pages",
            icon: FileText
          },
          {
            label: "Total Reading Time",
            value: formatReadingHours(metrics.totalMinutesRead),
            sub: `${metrics.totalMinutesRead.toLocaleString()} total mins`,
            icon: Clock
          },
          {
            label: "Longest Streak",
            value: `${metrics.longestStreak} days`,
            sub: `Current: ${metrics.currentStreak} days`,
            icon: Flame
          },
          {
            label: "Achievements",
            value: `${unlockedAchievementsCount} / ${achievements.length}`,
            sub: "Milestones unlocked",
            icon: Trophy
          }
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <GlassCard key={stat.label} padding="18px 20px">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "8px"
                }}
              >
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    color: "#94A3B8",
                    textTransform: "uppercase"
                  }}
                >
                  {stat.label}
                </span>
                <Icon size={17} color="#A0BDDB" />
              </div>
              <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#FFFFFF" }}>
                {stat.value}
              </div>
              <div style={{ fontSize: "0.78rem", color: "#A0BDDB", marginTop: "4px" }}>
                {stat.sub}
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* 3. Two-Column Settings Forms */}
      <div className="grid-2col">
        {/* Left Column: Profile Info & Reading Preferences */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Personal Information Form */}
          <GlassCard padding="24px">
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
              <User size={19} color="#A0BDDB" />
              <div>
                <h3 style={{ fontSize: "1.12rem", fontWeight: 700, color: "#FFFFFF" }}>
                  Personal Profile
                </h3>
                <p style={{ fontSize: "0.82rem", color: "#94A3B8" }}>
                  Update your public display name, avatar image URL, and reader bio
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSaveProfile}
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <InputField
                label="Display Name / Username"
                placeholder="e.g., Muhammadrizo Rustamov"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />

              <InputField
                label="Profile Picture URL (Optional)"
                placeholder="https://images.unsplash.com/..."
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
              />

              <InputField
                label="Reader Bio & Motto (Optional)"
                as="textarea"
                rows={3}
                placeholder="Share your reading philosophy, favorite authors, or current focus..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Button
                  type="submit"
                  variant="primary"
                  icon={Save}
                  disabled={savingProfile}
                >
                  {savingProfile ? "Saving Profile..." : "Save Profile Info"}
                </Button>
              </div>
            </form>
          </GlassCard>

          {/* Reading Preferences Form */}
          <GlassCard padding="24px">
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
              <Sliders size={19} color="#A0BDDB" />
              <div>
                <h3 style={{ fontSize: "1.12rem", fontWeight: 700, color: "#FFFFFF" }}>
                  Reading Preferences & Default Targets
                </h3>
                <p style={{ fontSize: "0.82rem", color: "#94A3B8" }}>
                  Configure your baseline reading habit goals and preferred category
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSavePreferences}
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <InputField
                label="Preferred Reading Category"
                as="select"
                value={favoriteGenre}
                onChange={(e) => setFavoriteGenre(e.target.value)}
                options={BOOK_GENRES.map((g) => ({ value: g, label: g }))}
              />

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "12px"
                }}
              >
                <InputField
                  label="Daily Page Target"
                  type="number"
                  min="1"
                  value={dailyPageGoal}
                  onChange={(e) => setDailyPageGoal(e.target.value)}
                  required
                />
                <InputField
                  label="Weekly Page Target"
                  type="number"
                  min="1"
                  value={weeklyPageGoal}
                  onChange={(e) => setWeeklyPageGoal(e.target.value)}
                  required
                />
                <InputField
                  label="Monthly Page Target"
                  type="number"
                  min="1"
                  value={monthlyPageGoal}
                  onChange={(e) => setMonthlyPageGoal(e.target.value)}
                  required
                />
                <InputField
                  label="Annual Book Target"
                  type="number"
                  min="1"
                  value={yearlyBookGoal}
                  onChange={(e) => setYearlyBookGoal(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Button
                  type="submit"
                  variant="primary"
                  icon={Save}
                  disabled={savingPrefs}
                >
                  {savingPrefs ? "Saving Preferences..." : "Save Preferences"}
                </Button>
              </div>
            </form>
          </GlassCard>
        </div>

        {/* Right Column: Password Management & Account Security */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Password Management */}
          <GlassCard padding="24px">
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
              <Lock size={19} color="#A0BDDB" />
              <div>
                <h3 style={{ fontSize: "1.12rem", fontWeight: 700, color: "#FFFFFF" }}>
                  Password & Security Management
                </h3>
                <p style={{ fontSize: "0.82rem", color: "#94A3B8" }}>
                  Update your password or request a secure password reset email
                </p>
              </div>
            </div>

            <form
              onSubmit={handlePasswordChange}
              style={{ display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <InputField
                label="New Password"
                type="password"
                placeholder="At least 6 characters..."
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />

              <InputField
                label="Confirm New Password"
                type="password"
                placeholder="Re-enter new password..."
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  paddingTop: "6px"
                }}
              >
                <Button
                  type="button"
                  variant="outline"
                  icon={KeyRound}
                  onClick={handleSendResetEmail}
                  disabled={sendingResetEmail}
                >
                  {sendingResetEmail ? "Sending Link..." : "Send Reset Link to Email"}
                </Button>

                <Button
                  type="submit"
                  variant="primary"
                  icon={ShieldCheck}
                  disabled={updatingPassword}
                >
                  {updatingPassword ? "Updating..." : "Update Password"}
                </Button>
              </div>
            </form>
          </GlassCard>

          {/* Account & Data Privacy Card */}
          <GlassCard padding="24px">
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <Camera size={19} color="#A0BDDB" />
              <div>
                <h3 style={{ fontSize: "1.12rem", fontWeight: 700, color: "#FFFFFF" }}>
                  Account & Data Ownership
                </h3>
                <p style={{ fontSize: "0.82rem", color: "#94A3B8" }}>
                  Your reading records are strictly private and isolated to your Firebase UID
                </p>
              </div>
            </div>

            <div
              style={{
                padding: "14px 16px",
                borderRadius: "14px",
                background: "rgba(8, 8, 19, 0.65)",
                border: "1px solid rgba(255, 255, 255, 0.07)",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                fontSize: "0.84rem",
                marginBottom: "18px"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                <span style={{ color: "#94A3B8" }}>Authenticated Email:</span>
                <span style={{ color: "#FFFFFF", fontWeight: 600 }}>{user?.email}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                <span style={{ color: "#94A3B8" }}>Account UID:</span>
                <span style={{ color: "#A0BDDB", fontFamily: "monospace", fontSize: "0.78rem" }}>
                  {user?.uid}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                <span style={{ color: "#94A3B8" }}>Cloud Sync Status:</span>
                <span style={{ color: "#34D399", fontWeight: 600 }}>
                  Active • Firestore Production Mode
                </span>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
              <Button variant="secondary" icon={Download} onClick={handleExportData}>
                Download Full Data Backup
              </Button>
              <Button variant="danger" icon={LogOut} onClick={handleSignOut}>
                Sign Out of Account
              </Button>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}