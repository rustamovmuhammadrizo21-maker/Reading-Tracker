import { useState, useMemo } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Flame,
  Trophy,
  FileText,
  Clock,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Sparkles
} from "lucide-react";
import { useReading } from "../context/ReadingContext";
import { useToast } from "../context/ToastContext";
import { deleteReadingSession } from "../services/sessionService";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import Skeleton from "../components/ui/Skeleton";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import SessionModal from "../components/modals/SessionModal";
import StreakRecordsPanel from "../components/ui/StreakRecordsPanel";
import { getTodayStr, formatReadableDate } from "../utils/dateUtils";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CalendarPage() {
  const {
    books,
    sessions,
    streakData,
    preferences,
    loadingData,
    refreshReadingData
  } = useReading();
  const { showToast } = useToast();

  const todayStr = getTodayStr();
  const now = new Date();

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateStr, setSelectedDateStr] = useState(todayStr);

  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [deletingSession, setDeletingSession] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const dailyGoal = Number(preferences?.dailyPageGoal) || 30;

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToDate = (dateStr) => {
    const [y, m] = dateStr.split("-").map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
    setSelectedDateStr(dateStr);
  };

  const handleJumpToToday = () => {
    handleJumpToDate(getTodayStr());
  };

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const leadingEmptyDays = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
    const totalDaysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells = [];

    for (let i = 0; i < leadingEmptyDays; i++) {
      cells.push({ empty: true, key: `empty-${i}` });
    }

    for (let day = 1; day <= totalDaysInMonth; day++) {
      const mStr = String(viewMonth + 1).padStart(2, "0");
      const dStr = String(day).padStart(2, "0");
      const dateStr = `${viewYear}-${mStr}-${dStr}`;
      const activity = streakData.dailyMap[dateStr] || {
        pages: 0,
        minutes: 0,
        sessionsCount: 0
      };

      cells.push({
        empty: false,
        key: dateStr,
        day,
        dateStr,
        pages: activity.pages,
        minutes: activity.minutes,
        sessionsCount: activity.sessionsCount,
        goalMet: activity.pages >= dailyGoal
      });
    }

    return cells;
  }, [viewYear, viewMonth, streakData.dailyMap, dailyGoal]);

  const monthSummary = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
    let pages = 0;
    let minutes = 0;
    let activeDays = 0;
    let goalMetDays = 0;

    Object.entries(streakData.dailyMap).forEach(([dateStr, info]) => {
      if (dateStr.startsWith(prefix)) {
        pages += info.pages || 0;
        minutes += info.minutes || 0;
        if ((info.pages || 0) > 0) activeDays += 1;
        if ((info.pages || 0) >= dailyGoal) goalMetDays += 1;
      }
    });

    return { pages, minutes, activeDays, goalMetDays };
  }, [viewYear, viewMonth, streakData.dailyMap, dailyGoal]);

  const selectedDaySessions = useMemo(() => {
    return sessions.filter((s) => s.dateStr === selectedDateStr);
  }, [sessions, selectedDateStr]);

  const selectedDayTotals = useMemo(() => {
    return streakData.dailyMap[selectedDateStr] || {
      pages: 0,
      minutes: 0,
      sessionsCount: 0
    };
  }, [streakData.dailyMap, selectedDateStr]);

  const selectedDayProgressPct = Math.min(
    100,
    Math.round((selectedDayTotals.pages / dailyGoal) * 100)
  );

  const handleAddSessionForDay = () => {
    setEditingSession(null);
    setSessionModalOpen(true);
  };

  const handleEditSession = (session) => {
    setEditingSession(session);
    setSessionModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingSession) return;
    setDeleteLoading(true);
    try {
      const associatedBook =
        books.find((b) => b.id === deletingSession.bookId) || null;
      await deleteReadingSession(deletingSession, associatedBook);
      showToast({
        title: "Session Removed",
        message: "Calendar activity and book progress updated.",
        type: "info"
      });
      setDeletingSession(null);
      await refreshReadingData();
    } catch (err) {
      showToast({
        title: "Error Deleting Session",
        message: err.message || "Failed to delete reading session.",
        type: "error"
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  const getCellIntensityStyle = (cell, isSelected, isToday) => {
    let bg = "rgba(8, 8, 19, 0.55)";
    let border = "rgba(255, 255, 255, 0.06)";

    if (cell.pages > 0 && cell.pages < dailyGoal * 0.5) {
      bg = "rgba(160, 189, 219, 0.14)";
      border = "rgba(160, 189, 219, 0.28)";
    } else if (cell.pages >= dailyGoal * 0.5 && cell.pages < dailyGoal) {
      bg = "rgba(160, 189, 219, 0.26)";
      border = "rgba(160, 189, 219, 0.45)";
    } else if (cell.pages >= dailyGoal) {
      bg = "rgba(160, 189, 219, 0.42)";
      border = "rgba(160, 189, 219, 0.75)";
    }

    if (isSelected) {
      border = "#FFFFFF";
    } else if (isToday && cell.pages === 0) {
      border = "rgba(160, 189, 219, 0.55)";
    }

    return {
      background: bg,
      border: `1.5px solid ${border}`,
      boxShadow: isSelected
        ? "0 0 0 3px rgba(160, 189, 219, 0.25)"
        : "none"
    };
  };

  if (loadingData) {
    return (
      <div>
        <div className="page-header">
          <Skeleton height="56px" width="280px" />
          <Skeleton height="44px" width="180px" />
        </div>
        <div className="kpi-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} height="115px" />
          ))}
        </div>
        <div className="grid-2col">
          <Skeleton height="460px" />
          <Skeleton height="460px" />
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Reading Calendar & Streak</h1>
          <p className="page-subtitle">
            Visualize your daily reading consistency, streak records, and session logs by date
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={handleJumpToToday}>
            Jump to Today
          </Button>
          <Button variant="primary" icon={Plus} onClick={handleAddSessionForDay}>
            Log for {formatReadableDate(selectedDateStr, { shortMonth: true })}
          </Button>
        </div>
      </div>

      {/* Top Streak & Monthly Overview Cards */}
      <div className="kpi-grid">
        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.78rem", color: "#94A3B8", fontWeight: 600 }}>
              CURRENT STREAK
            </span>
            <Flame size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#FFFFFF" }}>
            {streakData.currentStreak} {streakData.currentStreak === 1 ? "day" : "days"}
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            {streakData.isReadToday ? "Locked in for today" : "Log today to extend streak"}
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.78rem", color: "#94A3B8", fontWeight: 600 }}>
              LONGEST STREAK
            </span>
            <Trophy size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#FFFFFF" }}>
            {streakData.longestStreak} {streakData.longestStreak === 1 ? "day" : "days"}
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            All-time personal record
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.78rem", color: "#94A3B8", fontWeight: 600 }}>
              ACTIVE DAYS ({MONTH_NAMES[viewMonth].slice(0, 3).toUpperCase()})
            </span>
            <CalendarIcon size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#FFFFFF" }}>
            {monthSummary.activeDays} days
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            {monthSummary.goalMetDays} days met daily goal ({dailyGoal}p)
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.78rem", color: "#94A3B8", fontWeight: 600 }}>
              MONTHLY VOLUME
            </span>
            <FileText size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#FFFFFF" }}>
            {monthSummary.pages.toLocaleString()} <span style={{ fontSize: "1rem" }}>pages</span>
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            {monthSummary.minutes.toLocaleString()} minutes in {MONTH_NAMES[viewMonth]}
          </div>
        </GlassCard>
      </div>

      {/* Main Two-Column Calendar + Daily Inspector */}
      <div className="grid-2col">
        {/* Interactive Monthly Grid */}
        <GlassCard padding="24px">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "22px",
              flexWrap: "wrap",
              gap: "12px"
            }}
          >
            <div>
              <h2 style={{ fontSize: "1.3rem", fontWeight: 700, color: "#FFFFFF" }}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </h2>
              <p style={{ fontSize: "0.82rem", color: "#94A3B8", marginTop: "2px" }}>
                Select any day to inspect or log reading sessions
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                onClick={handlePrevMonth}
                title="Previous Month"
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "10px",
                  background: "rgba(8, 8, 19, 0.7)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer"
                }}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={handleNextMonth}
                title="Next Month"
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "10px",
                  background: "rgba(8, 8, 19, 0.7)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer"
                }}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: "8px",
              marginBottom: "10px",
              textAlign: "center"
            }}
          >
            {WEEKDAYS.map((dayName) => (
              <div
                key={dayName}
                style={{
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  color: "#94A3B8",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em"
                }}
              >
                {dayName}
              </div>
            ))}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: "8px"
            }}
          >
            {calendarDays.map((cell) => {
              if (cell.empty) {
                return <div key={cell.key} style={{ minHeight: "74px" }} />;
              }

              const isSelected = cell.dateStr === selectedDateStr;
              const isToday = cell.dateStr === todayStr;
              const intensityStyle = getCellIntensityStyle(cell, isSelected, isToday);

              return (
                <div
                  key={cell.key}
                  onClick={() => setSelectedDateStr(cell.dateStr)}
                  style={{
                    minHeight: "74px",
                    borderRadius: "12px",
                    padding: "8px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    ...intensityStyle
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between"
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.84rem",
                        fontWeight: isToday || isSelected ? 700 : 600,
                        color: isToday ? "#A0BDDB" : "#FFFFFF"
                      }}
                    >
                      {cell.day}
                    </span>

                    {cell.goalMet && (
                      <CheckCircle2 size={13} color="#34D399" title="Daily Goal Reached" />
                    )}
                  </div>

                  {cell.pages > 0 ? (
                    <div>
                      <div
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          color: "#FFFFFF"
                        }}
                      >
                        {cell.pages}p
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: "3px",
                          marginTop: "3px"
                        }}
                      >
                        {Array.from({
                          length: Math.min(4, cell.sessionsCount)
                        }).map((_, idx) => (
                          <span
                            key={idx}
                            style={{
                              width: "5px",
                              height: "5px",
                              borderRadius: "50%",
                              backgroundColor: "#A0BDDB"
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: "0.7rem", color: "#64748B" }}>—</div>
                  )}
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: "20px",
              paddingTop: "16px",
              borderTop: "1px solid rgba(255, 255, 255, 0.07)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
              fontSize: "0.76rem",
              color: "#94A3B8"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span>Activity Level:</span>
              <span
                style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "4px",
                  background: "rgba(8, 8, 19, 0.7)",
                  border: "1px solid rgba(255, 255, 255, 0.1)"
                }}
              />
              <span
                style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "4px",
                  background: "rgba(160, 189, 219, 0.16)"
                }}
              />
              <span
                style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "4px",
                  background: "rgba(160, 189, 219, 0.28)"
                }}
              />
              <span
                style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "4px",
                  background: "rgba(160, 189, 219, 0.45)"
                }}
              />
              <span>Daily Goal ({dailyGoal}p+)</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <CheckCircle2 size={14} color="#34D399" />
              <span>Goal Met</span>
            </div>
          </div>
        </GlassCard>

        {/* Daily History & Session Inspector Panel */}
        <GlassCard padding="24px">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "18px"
            }}
          >
            <div>
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "#A0BDDB",
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em"
                }}
              >
                {selectedDateStr === todayStr ? "Today's Activity" : "Selected Date"}
              </div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, color: "#FFFFFF", marginTop: "2px" }}>
                {formatReadableDate(selectedDateStr)}
              </h3>
            </div>

            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={handleAddSessionForDay}
            >
              Add Session
            </Button>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
              marginBottom: "18px"
            }}
          >
            <div
              style={{
                padding: "14px",
                borderRadius: "14px",
                background: "rgba(8, 8, 19, 0.65)",
                border: "1px solid rgba(255, 255, 255, 0.07)"
              }}
            >
              <div style={{ fontSize: "0.75rem", color: "#94A3B8" }}>PAGES READ</div>
              <div style={{ fontSize: "1.45rem", fontWeight: 700, color: "#A0BDDB", marginTop: "4px" }}>
                {selectedDayTotals.pages} <span style={{ fontSize: "0.85rem" }}>pages</span>
              </div>
            </div>

            <div
              style={{
                padding: "14px",
                borderRadius: "14px",
                background: "rgba(8, 8, 19, 0.65)",
                border: "1px solid rgba(255, 255, 255, 0.07)"
              }}
            >
              <div style={{ fontSize: "0.75rem", color: "#94A3B8" }}>READING TIME</div>
              <div style={{ fontSize: "1.45rem", fontWeight: 700, color: "#FFFFFF", marginTop: "4px" }}>
                {selectedDayTotals.minutes} <span style={{ fontSize: "0.85rem" }}>mins</span>
              </div>
            </div>
          </div>

          <div
            style={{
              padding: "14px 16px",
              borderRadius: "14px",
              background: "rgba(160, 189, 219, 0.07)",
              border: "1px solid rgba(160, 189, 219, 0.2)",
              marginBottom: "20px"
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.82rem",
                marginBottom: "8px"
              }}
            >
              <span style={{ color: "#CBD5E1", fontWeight: 600 }}>Daily Target Progress</span>
              <span style={{ color: "#A0BDDB", fontWeight: 700 }}>
                {selectedDayTotals.pages} / {dailyGoal} pages ({selectedDayProgressPct}%)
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
                  width: `${selectedDayProgressPct}%`,
                  height: "100%",
                  background:
                    selectedDayProgressPct >= 100
                      ? "#34D399"
                      : "linear-gradient(90deg, #A0BDDB, #d6e6f7)",
                  transition: "width 0.35s ease"
                }}
              />
            </div>
          </div>

          <div>
            <div
              style={{
                fontSize: "0.8rem",
                fontWeight: 600,
                color: "#94A3B8",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: "12px"
              }}
            >
              Sessions on This Date ({selectedDaySessions.length})
            </div>

            {selectedDaySessions.length === 0 ? (
              <div
                style={{
                  padding: "32px 18px",
                  borderRadius: "14px",
                  background: "rgba(8, 8, 19, 0.5)",
                  border: "1px dashed rgba(160, 189, 219, 0.25)",
                  textAlign: "center"
                }}
              >
                <Sparkles size={22} color="#A0BDDB" style={{ marginBottom: "8px" }} />
                <div style={{ fontSize: "0.92rem", fontWeight: 600, color: "#FFFFFF" }}>
                  No reading sessions logged
                </div>
                <p style={{ fontSize: "0.82rem", color: "#94A3B8", margin: "6px 0 14px" }}>
                  You can log a session for {formatReadableDate(selectedDateStr, { shortMonth: true })} right now.
                </p>
                <Button variant="outline" size="sm" icon={Plus} onClick={handleAddSessionForDay}>
                  Log Session for This Day
                </Button>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {selectedDaySessions.map((session) => (
                  <div
                    key={session.id}
                    style={{
                      padding: "14px",
                      borderRadius: "12px",
                      background: "rgba(8, 8, 19, 0.7)",
                      border: "1px solid rgba(255, 255, 255, 0.08)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px"
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: "10px"
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.94rem", color: "#FFFFFF" }}>
                          {session.bookTitle}
                        </div>
                        <div
                          style={{
                            fontSize: "0.8rem",
                            color: "#A0BDDB",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            marginTop: "3px"
                          }}
                        >
                          <span>+{session.pagesRead} pages</span>
                          <span>•</span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <Clock size={12} /> {session.durationMinutes} mins
                          </span>
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          onClick={() => handleEditSession(session)}
                          title="Edit Session"
                          style={{
                            padding: "6px 8px",
                            borderRadius: "8px",
                            background: "rgba(160, 189, 219, 0.12)",
                            border: "1px solid rgba(160, 189, 219, 0.25)",
                            color: "#A0BDDB",
                            cursor: "pointer"
                          }}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => setDeletingSession(session)}
                          title="Delete Session"
                          style={{
                            padding: "6px 8px",
                            borderRadius: "8px",
                            background: "rgba(248, 113, 113, 0.12)",
                            border: "1px solid rgba(248, 113, 113, 0.25)",
                            color: "#F87171",
                            cursor: "pointer"
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {session.notes && (
                      <div
                        style={{
                          fontSize: "0.8rem",
                          color: "#CBD5E1",
                          fontStyle: "italic",
                          paddingTop: "6px",
                          borderTop: "1px solid rgba(255, 255, 255, 0.06)"
                        }}
                      >
                        &ldquo;{session.notes}&rdquo;
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Step 12: Comprehensive Streak Engine, 14-Day Chain & Personal Records */}
      <StreakRecordsPanel
        streakData={streakData}
        onSelectDate={handleJumpToDate}
        onLogToday={() => {
          handleJumpToToday();
          setEditingSession(null);
          setSessionModalOpen(true);
        }}
      />

      {/* Add / Edit Session Modal */}
      <SessionModal
        isOpen={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        initialSession={editingSession}
        defaultDateStr={selectedDateStr}
      />

      {/* Delete Session Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingSession)}
        onClose={() => setDeletingSession(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Session from Calendar"
        message={
          deletingSession
            ? `Delete this ${deletingSession.pagesRead}-page reading session on ${formatReadableDate(
                deletingSession.dateStr
              )}?`
            : ""
        }
        confirmLabel="Delete Session"
        loading={deleteLoading}
      />
    </div>
  );
}