import { useState, useMemo, useEffect } from "react";
import {
  Target,
  Plus,
  Settings2,
  CheckCircle2,
  Clock,
  Calendar,
  Edit3,
  Trash2,
  Trophy,
  BookOpen,
  FileText,
  Sparkles
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useReading } from "../context/ReadingContext";
import { useToast } from "../context/ToastContext";
import {
  GOAL_TYPES,
  getDefaultDatesForGoalType,
  createGoalInFirestore,
  updateGoalInFirestore,
  deleteGoalFromFirestore,
  evaluateGoalProgress,
  markGoalCompletionNotified
} from "../services/goalService";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import InputField from "../components/ui/InputField";
import Modal from "../components/ui/Modal";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import { formatReadableDate, getTodayStr } from "../utils/dateUtils";

const INITIAL_GOAL_FORM = {
  title: "",
  type: "monthly_pages",
  metric: "pages",
  targetValue: "500",
  startDate: getTodayStr(),
  endDate: getTodayStr(),
  notes: ""
};

export default function GoalsPage() {
  const { user, userProfile, updateProfileInfo } = useAuth();
  const {
    books,
    sessions,
    goals,
    metrics,
    preferences,
    loadingData,
    refreshReadingData
  } = useReading();
  const { showToast } = useToast();

  // Filter Tabs: "all" | "active" | "completed"
  const [activeTab, setActiveTab] = useState("all");

  // Core Habit Targets Modal State
  const [coreModalOpen, setCoreModalOpen] = useState(false);
  const [coreSaving, setCoreSaving] = useState(false);
  const [coreForm, setCoreForm] = useState({
    dailyPageGoal: 30,
    weeklyPageGoal: 210,
    monthlyPageGoal: 900,
    yearlyBookGoal: 20
  });

  // Custom Goal Modal & Delete State
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [goalForm, setGoalForm] = useState(INITIAL_GOAL_FORM);
  const [goalError, setGoalError] = useState("");
  const [goalSaving, setGoalSaving] = useState(false);

  const [deletingGoal, setDeletingGoal] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Sync Core Targets Form with User Preferences
  useEffect(() => {
    setCoreForm({
      dailyPageGoal: Number(preferences?.dailyPageGoal) || 30,
      weeklyPageGoal: Number(preferences?.weeklyPageGoal) || 210,
      monthlyPageGoal: Number(preferences?.monthlyPageGoal) || 900,
      yearlyBookGoal: Number(preferences?.yearlyBookGoal) || 20
    });
  }, [preferences]);

  // Evaluate all custom goals against live Firestore data
  const evaluatedGoals = useMemo(() => {
    return goals.map((g) => evaluateGoalProgress(g, books, sessions));
  }, [goals, books, sessions]);

  // Trigger achievement notification when a custom goal reaches 100%
  useEffect(() => {
    if (loadingData) return;
    evaluatedGoals.forEach(async (g) => {
      if (g.isCompleted && !g.notifiedCompletion) {
        try {
          await markGoalCompletionNotified(g.id);
          showToast({
            title: "Reading Goal Achieved! 🏆",
            message: `You completed your goal "${g.title}" (${g.targetValue} ${g.metric})!`,
            type: "achievement",
            duration: 6000
          });
          await refreshReadingData();
        } catch (err) {
          console.error("Failed to update goal notification flag:", err);
        }
      }
    });
  }, [evaluatedGoals, loadingData, showToast, refreshReadingData]);

  // Filtered Custom Goals
  const filteredGoals = useMemo(() => {
    if (activeTab === "active") {
      return evaluatedGoals.filter((g) => !g.isCompleted);
    }
    if (activeTab === "completed") {
      return evaluatedGoals.filter((g) => g.isCompleted || g.isExpired);
    }
    return evaluatedGoals;
  }, [evaluatedGoals, activeTab]);

  // Core Habit Target Calculations
  const coreTargets = useMemo(() => {
    const dailyTarget = Math.max(1, Number(preferences?.dailyPageGoal) || 30);
    const weeklyTarget = Math.max(1, Number(preferences?.weeklyPageGoal) || 210);
    const monthlyTarget = Math.max(1, Number(preferences?.monthlyPageGoal) || 900);
    const yearlyTarget = Math.max(1, Number(preferences?.yearlyBookGoal) || 20);

    return [
      {
        key: "daily",
        label: "Daily Page Goal",
        period: "Today",
        current: metrics.todayPages,
        target: dailyTarget,
        unit: "pages",
        pct: Math.min(100, Math.round((metrics.todayPages / dailyTarget) * 100)),
        icon: FileText
      },
      {
        key: "weekly",
        label: "Weekly Page Goal",
        period: "This Week (Mon–Sun)",
        current: metrics.weeklyPages,
        target: weeklyTarget,
        unit: "pages",
        pct: Math.min(100, Math.round((metrics.weeklyPages / weeklyTarget) * 100)),
        icon: Calendar
      },
      {
        key: "monthly",
        label: "Monthly Page Goal",
        period: "Current Month",
        current: metrics.monthlyPages,
        target: monthlyTarget,
        unit: "pages",
        pct: Math.min(100, Math.round((metrics.monthlyPages / monthlyTarget) * 100)),
        icon: Target
      },
      {
        key: "yearly",
        label: "Yearly Book Goal",
        period: `${new Date().getFullYear()} Annual Target`,
        current: metrics.yearlyCompletedBooks,
        target: yearlyTarget,
        unit: "books",
        pct: Math.min(100, Math.round((metrics.yearlyCompletedBooks / yearlyTarget) * 100)),
        icon: BookOpen
      }
    ];
  }, [preferences, metrics]);

  // Save Core Habit Targets
  const handleSaveCoreTargets = async (e) => {
    e.preventDefault();
    setCoreSaving(true);
    try {
      const updatedPrefs = {
        ...(userProfile?.preferences || {}),
        dailyPageGoal: Math.max(1, parseInt(coreForm.dailyPageGoal, 10) || 30),
        weeklyPageGoal: Math.max(1, parseInt(coreForm.weeklyPageGoal, 10) || 210),
        monthlyPageGoal: Math.max(1, parseInt(coreForm.monthlyPageGoal, 10) || 900),
        yearlyBookGoal: Math.max(1, parseInt(coreForm.yearlyBookGoal, 10) || 20)
      };

      await updateProfileInfo({ preferences: updatedPrefs });
      showToast({
        title: "Core Goals Updated",
        message: "Your daily, weekly, monthly, and yearly reading targets have been saved.",
        type: "success"
      });
      setCoreModalOpen(false);
    } catch (err) {
      showToast({
        title: "Update Failed",
        message: err.message || "Could not update reading preferences.",
        type: "error"
      });
    } finally {
      setCoreSaving(false);
    }
  };

  // Open Create / Edit Custom Goal Modal
  const handleOpenCreateGoal = () => {
    const defaultDates = getDefaultDatesForGoalType("monthly_pages");
    setEditingGoal(null);
    setGoalForm({
      title: "",
      type: "monthly_pages",
      metric: "pages",
      targetValue: "500",
      startDate: defaultDates.startDate,
      endDate: defaultDates.endDate,
      notes: ""
    });
    setGoalError("");
    setGoalModalOpen(true);
  };

  const handleOpenEditGoal = (goal) => {
    setEditingGoal(goal);
    setGoalForm({
      title: goal.title || "",
      type: goal.type || "custom_pages",
      metric: goal.metric || "pages",
      targetValue: String(goal.targetValue || 100),
      startDate: goal.startDate || getTodayStr(),
      endDate: goal.endDate || getTodayStr(),
      notes: goal.notes || ""
    });
    setGoalError("");
    setGoalModalOpen(true);
  };

  const handleGoalTypeChange = (newType) => {
    const typeObj = GOAL_TYPES.find((t) => t.value === newType);
    const dates = getDefaultDatesForGoalType(newType);
    setGoalForm((prev) => ({
      ...prev,
      type: newType,
      metric: typeObj?.defaultMetric || "pages",
      startDate: dates.startDate,
      endDate: dates.endDate,
      title: prev.title || typeObj?.label || ""
    }));
  };

  const handleSaveCustomGoal = async (e) => {
    e.preventDefault();
    setGoalError("");
    setGoalSaving(true);
    try {
      if (editingGoal) {
        await updateGoalInFirestore(editingGoal.id, goalForm);
        showToast({
          title: "Goal Updated",
          message: `"${goalForm.title}" has been updated.`,
          type: "success"
        });
      } else {
        await createGoalInFirestore(user.uid, goalForm);
        showToast({
          title: "New Goal Created",
          message: `"${goalForm.title}" is now actively tracking your reading progress.`,
          type: "success"
        });
      }
      await refreshReadingData();
      setGoalModalOpen(false);
    } catch (err) {
      setGoalError(err.message || "Failed to save goal.");
    } finally {
      setGoalSaving(false);
    }
  };

  const handleConfirmDeleteGoal = async () => {
    if (!deletingGoal) return;
    setDeleteLoading(true);
    try {
      await deleteGoalFromFirestore(deletingGoal.id);
      showToast({
        title: "Goal Deleted",
        message: `"${deletingGoal.title}" was removed.`,
        type: "info"
      });
      setDeletingGoal(null);
      await refreshReadingData();
    } catch (err) {
      showToast({
        title: "Delete Failed",
        message: err.message || "Could not delete goal.",
        type: "error"
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loadingData) {
    return (
      <div>
        <div className="page-header">
          <Skeleton height="56px" width="280px" />
          <Skeleton height="44px" width="220px" />
        </div>
        <div className="kpi-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} height="165px" />
          ))}
        </div>
        <Skeleton height="320px" />
      </div>
    );
  }

  const completedGoalsCount = evaluatedGoals.filter((g) => g.isCompleted).length;
  const activeGoalsCount = evaluatedGoals.filter((g) => !g.isCompleted).length;

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Reading Goals</h1>
          <p className="page-subtitle">
            Set daily, weekly, monthly, yearly, and custom milestones to stay consistent
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Button
            variant="secondary"
            icon={Settings2}
            onClick={() => setCoreModalOpen(true)}
          >
            Modify Core Targets
          </Button>
          <Button variant="primary" icon={Plus} onClick={handleOpenCreateGoal}>
            Create Custom Goal
          </Button>
        </div>
      </div>

      {/* Section 1: Core Habit Targets */}
      <div style={{ marginBottom: "32px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "14px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Sparkles size={16} color="#A0BDDB" />
            <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#FFFFFF" }}>
              Core Habit Targets
            </h2>
          </div>
          <span style={{ fontSize: "0.8rem", color: "#94A3B8" }}>
            Automatically synced with Dashboard & Calendar
          </span>
        </div>

        <div className="kpi-grid">
          {coreTargets.map((item) => {
            const Icon = item.icon;
            const achieved = item.pct >= 100;

            return (
              <GlassCard key={item.key} interactive padding="22px">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "12px"
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        color: "#94A3B8",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em"
                      }}
                    >
                      {item.period}
                    </div>
                    <h3 style={{ fontSize: "1.02rem", fontWeight: 700, color: "#FFFFFF", marginTop: "2px" }}>
                      {item.label}
                    </h3>
                  </div>

                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "11px",
                      background: achieved
                        ? "rgba(52, 211, 153, 0.14)"
                        : "rgba(160, 189, 219, 0.1)",
                      border: achieved
                        ? "1px solid rgba(52, 211, 153, 0.35)"
                        : "1px solid rgba(160, 189, 219, 0.22)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    {achieved ? (
                      <CheckCircle2 size={19} color="#34D399" />
                    ) : (
                      <Icon size={18} color="#A0BDDB" />
                    )}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    marginBottom: "10px"
                  }}
                >
                  <div style={{ fontSize: "1.65rem", fontWeight: 700, color: "#FFFFFF" }}>
                    {item.current.toLocaleString()}{" "}
                    <span style={{ fontSize: "0.9rem", color: "#94A3B8", fontWeight: 500 }}>
                      / {item.target.toLocaleString()} {item.unit}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "0.86rem",
                      fontWeight: 700,
                      color: achieved ? "#34D399" : "#A0BDDB"
                    }}
                  >
                    {item.pct}%
                  </span>
                </div>

                <div
                  style={{
                    width: "100%",
                    height: "8px",
                    borderRadius: "99px",
                    background: "rgba(255, 255, 255, 0.08)",
                    overflow: "hidden"
                  }}
                >
                  <div
                    style={{
                      width: `${item.pct}%`,
                      height: "100%",
                      borderRadius: "99px",
                      background: achieved
                        ? "#34D399"
                        : "linear-gradient(90deg, #A0BDDB, #d6e6f7)",
                      transition: "width 0.4s ease"
                    }}
                  />
                </div>
              </GlassCard>
            );
          })}
        </div>
      </div>

      {/* Section 2: Custom & Time-Bound Goals + Goal History */}
      <div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "18px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Trophy size={17} color="#A0BDDB" />
            <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#FFFFFF" }}>
              Custom Goals & Goal History
            </h2>
          </div>

          {/* Filter Tabs */}
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {[
              { key: "all", label: `All Goals (${evaluatedGoals.length})` },
              { key: "active", label: `In Progress (${activeGoalsCount})` },
              { key: "completed", label: `Completed / History (${completedGoalsCount})` }
            ].map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "10px",
                    border: active
                      ? "1px solid #A0BDDB"
                      : "1px solid rgba(255, 255, 255, 0.08)",
                    background: active ? "#A0BDDB" : "rgba(20, 20, 20, 0.65)",
                    color: active ? "#080813" : "#CBD5E1",
                    fontSize: "0.82rem",
                    fontWeight: active ? 700 : 500,
                    cursor: "pointer"
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredGoals.length === 0 ? (
          <EmptyState
            icon={Target}
            title={
              evaluatedGoals.length === 0
                ? "No Custom Reading Goals Created Yet"
                : "No Goals Match This Filter"
            }
            description={
              evaluatedGoals.length === 0
                ? "Create a custom reading goal for a specific month, book challenge, or study sprint to track dedicated progress."
                : "Switch tabs above or create a new custom reading goal."
            }
            actionLabel="Create Custom Goal"
            onAction={handleOpenCreateGoal}
          />
        ) : (
          <div className="grid-equal">
            {filteredGoals.map((goal) => {
              const typeMeta = GOAL_TYPES.find((t) => t.value === goal.type);
              return (
                <GlassCard
                  key={goal.id}
                  interactive
                  padding="22px"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "16px",
                    border: goal.isCompleted
                      ? "1px solid rgba(52, 211, 153, 0.35)"
                      : undefined
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: "12px",
                        marginBottom: "10px"
                      }}
                    >
                      <div>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: "4px 9px",
                            borderRadius: "99px",
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            background: goal.isCompleted
                              ? "rgba(52, 211, 153, 0.14)"
                              : "rgba(160, 189, 219, 0.12)",
                            color: goal.isCompleted ? "#34D399" : "#A0BDDB",
                            border: goal.isCompleted
                              ? "1px solid rgba(52, 211, 153, 0.3)"
                              : "1px solid rgba(160, 189, 219, 0.25)",
                            marginBottom: "8px"
                          }}
                        >
                          {goal.isCompleted ? (
                            <>
                              <CheckCircle2 size={12} />
                              <span>Goal Completed</span>
                            </>
                          ) : (
                            <>
                              <Clock size={12} />
                              <span>{typeMeta?.label || "Custom Goal"}</span>
                            </>
                          )}
                        </span>

                        <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#FFFFFF" }}>
                          {goal.title}
                        </h3>
                      </div>

                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          onClick={() => handleOpenEditGoal(goal)}
                          title="Edit Goal"
                          style={{
                            padding: "7px 9px",
                            borderRadius: "9px",
                            background: "rgba(160, 189, 219, 0.1)",
                            border: "1px solid rgba(160, 189, 219, 0.25)",
                            color: "#A0BDDB",
                            cursor: "pointer"
                          }}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => setDeletingGoal(goal)}
                          title="Delete Goal"
                          style={{
                            padding: "7px 9px",
                            borderRadius: "9px",
                            background: "rgba(248, 113, 113, 0.1)",
                            border: "1px solid rgba(248, 113, 113, 0.25)",
                            color: "#F87171",
                            cursor: "pointer"
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        fontSize: "0.8rem",
                        color: "#94A3B8",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        marginBottom: "12px"
                      }}
                    >
                      <Calendar size={13} color="#A0BDDB" />
                      <span>
                        {formatReadableDate(goal.startDate, { shortMonth: true })} —{" "}
                        {formatReadableDate(goal.endDate, { shortMonth: true })}
                      </span>
                    </div>

                    {goal.notes && (
                      <p
                        style={{
                          fontSize: "0.83rem",
                          color: "#CBD5E1",
                          marginBottom: "14px",
                          lineHeight: 1.5
                        }}
                      >
                        {goal.notes}
                      </p>
                    )}
                  </div>

                  {/* Progress Bar & Stats */}
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        marginBottom: "7px"
                      }}
                    >
                      <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "#FFFFFF" }}>
                        {goal.currentValue.toLocaleString()} / {goal.targetValue.toLocaleString()}{" "}
                        <span style={{ fontSize: "0.8rem", color: "#94A3B8", fontWeight: 500 }}>
                          {goal.metric}
                        </span>
                      </span>
                      <span
                        style={{
                          fontSize: "0.86rem",
                          fontWeight: 700,
                          color: goal.isCompleted ? "#34D399" : "#A0BDDB"
                        }}
                      >
                        {goal.progressPct}%
                      </span>
                    </div>

                    <div
                      style={{
                        width: "100%",
                        height: "8px",
                        borderRadius: "99px",
                        background: "rgba(255, 255, 255, 0.08)",
                        overflow: "hidden",
                        marginBottom: "8px"
                      }}
                    >
                      <div
                        style={{
                          width: `${goal.progressPct}%`,
                          height: "100%",
                          borderRadius: "99px",
                          background: goal.isCompleted
                            ? "#34D399"
                            : "linear-gradient(90deg, #A0BDDB, #d6e6f7)",
                          transition: "width 0.35s ease"
                        }}
                      />
                    </div>

                    <div style={{ fontSize: "0.76rem", color: "#64748B" }}>
                      {goal.isCompleted
                        ? "Target reached! Great consistency."
                        : `${goal.remainingValue.toLocaleString()} ${goal.metric} remaining to reach target`}
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal 1: Modify Core Habit Targets */}
      <Modal
        isOpen={coreModalOpen}
        onClose={() => setCoreModalOpen(false)}
        title="Modify Core Reading Targets"
        subtitle="Adjust your baseline daily, weekly, monthly, and yearly reading goals"
        maxWidth="480px"
      >
        <form
          onSubmit={handleSaveCoreTargets}
          style={{ display: "flex", flexDirection: "column", gap: "16px" }}
        >
          <InputField
            label="Daily Page Goal (pages/day)"
            type="number"
            min="1"
            value={coreForm.dailyPageGoal}
            onChange={(e) =>
              setCoreForm((p) => ({ ...p, dailyPageGoal: e.target.value }))
            }
            required
          />
          <InputField
            label="Weekly Page Goal (pages/week)"
            type="number"
            min="1"
            value={coreForm.weeklyPageGoal}
            onChange={(e) =>
              setCoreForm((p) => ({ ...p, weeklyPageGoal: e.target.value }))
            }
            required
          />
          <InputField
            label="Monthly Page Goal (pages/month)"
            type="number"
            min="1"
            value={coreForm.monthlyPageGoal}
            onChange={(e) =>
              setCoreForm((p) => ({ ...p, monthlyPageGoal: e.target.value }))
            }
            required
          />
          <InputField
            label="Yearly Book Completion Goal (books/year)"
            type="number"
            min="1"
            value={coreForm.yearlyBookGoal}
            onChange={(e) =>
              setCoreForm((p) => ({ ...p, yearlyBookGoal: e.target.value }))
            }
            required
          />

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "10px",
              paddingTop: "12px",
              borderTop: "1px solid rgba(255, 255, 255, 0.08)"
            }}
          >
            <Button
              variant="secondary"
              onClick={() => setCoreModalOpen(false)}
              disabled={coreSaving}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={coreSaving}>
              {coreSaving ? "Saving..." : "Save Core Targets"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Create / Edit Custom Reading Goal */}
      <Modal
        isOpen={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? "Edit Reading Goal" : "Create Custom Reading Goal"}
        subtitle="Track progress toward a specific page, book, or reading time milestone"
        maxWidth="540px"
      >
        <form
          onSubmit={handleSaveCustomGoal}
          style={{ display: "flex", flexDirection: "column", gap: "16px" }}
        >
          {goalError && (
            <div
              style={{
                padding: "11px 14px",
                borderRadius: "10px",
                background: "rgba(248, 113, 113, 0.12)",
                border: "1px solid rgba(248, 113, 113, 0.3)",
                color: "#FCA5A5",
                fontSize: "0.85rem"
              }}
            >
              {goalError}
            </div>
          )}

          <InputField
            label="Goal Category"
            as="select"
            value={goalForm.type}
            onChange={(e) => handleGoalTypeChange(e.target.value)}
            options={GOAL_TYPES.map((t) => ({ value: t.value, label: t.label }))}
          />

          <InputField
            label="Goal Title"
            placeholder="e.g., Autumn Non-Fiction Sprint"
            value={goalForm.title}
            onChange={(e) => setGoalForm((p) => ({ ...p, title: e.target.value }))}
            required
          />

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px"
            }}
          >
            <InputField
              label="Target Metric"
              as="select"
              value={goalForm.metric}
              onChange={(e) => setGoalForm((p) => ({ ...p, metric: e.target.value }))}
              options={[
                { value: "pages", label: "Pages Read" },
                { value: "books", label: "Books Completed" },
                { value: "minutes", label: "Reading Minutes" }
              ]}
            />
            <InputField
              label="Target Value"
              type="number"
              min="1"
              placeholder="e.g., 500"
              value={goalForm.targetValue}
              onChange={(e) =>
                setGoalForm((p) => ({ ...p, targetValue: e.target.value }))
              }
              required
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px"
            }}
          >
            <InputField
              label="Start Date"
              type="date"
              value={goalForm.startDate}
              onChange={(e) =>
                setGoalForm((p) => ({ ...p, startDate: e.target.value }))
              }
              required
            />
            <InputField
              label="End Date"
              type="date"
              value={goalForm.endDate}
              onChange={(e) =>
                setGoalForm((p) => ({ ...p, endDate: e.target.value }))
              }
              required
            />
          </div>

          <InputField
            label="Motivation / Notes (Optional)"
            as="textarea"
            rows={2}
            placeholder="Why is this reading goal important to you?"
            value={goalForm.notes}
            onChange={(e) => setGoalForm((p) => ({ ...p, notes: e.target.value }))}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "10px",
              paddingTop: "12px",
              borderTop: "1px solid rgba(255, 255, 255, 0.08)"
            }}
          >
            <Button
              variant="secondary"
              onClick={() => setGoalModalOpen(false)}
              disabled={goalSaving}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={goalSaving}>
              {goalSaving ? "Saving..." : editingGoal ? "Save Changes" : "Create Goal"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Goal Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={handleConfirmDeleteGoal}
        title="Delete Reading Goal"
        message={
          deletingGoal
            ? `Are you sure you want to delete "${deletingGoal.title}"?`
            : ""
        }
        confirmLabel="Delete Goal"
        loading={deleteLoading}
      />
    </div>
  );
}