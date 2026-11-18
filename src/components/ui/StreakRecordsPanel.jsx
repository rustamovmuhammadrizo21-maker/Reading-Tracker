import {
  Flame,
  Trophy,
  Zap,
  CalendarCheck,
  Award,
  Clock,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import GlassCard from "./GlassCard";
import Button from "./Button";
import { formatReadableDate } from "../../utils/dateUtils";

export default function StreakRecordsPanel({
  streakData,
  onSelectDate,
  onLogToday
}) {
  if (!streakData) return null;

  const {
    currentStreak,
    currentStreakStart,
    longestStreak,
    longestStreakStart,
    longestStreakEnd,
    totalActiveDays,
    streakStatus,
    consistencyLast30Pct,
    activeInLast30,
    bestDayPages,
    bestDayMinutes,
    streakHistory = [],
    recentChain = []
  } = streakData;

  const statusConfig = {
    active_today: {
      badge: "Streak Locked In Today",
      color: "#34D399",
      bg: "rgba(52, 211, 153, 0.12)",
      border: "rgba(52, 211, 153, 0.35)",
      icon: CheckCircle2,
      message: `Great job! You have already recorded reading activity today. Your ${currentStreak}-day streak is safe.`
    },
    at_risk: {
      badge: "Action Needed Today",
      color: "#FBBF24",
      bg: "rgba(251, 191, 36, 0.12)",
      border: "rgba(251, 191, 36, 0.35)",
      icon: AlertCircle,
      message: `You have an active ${currentStreak}-day streak from yesterday! Log a session before midnight to reach ${currentStreak + 1} days.`
    },
    inactive: {
      badge: "Start a New Streak",
      color: "#A0BDDB",
      bg: "rgba(160, 189, 219, 0.12)",
      border: "rgba(160, 189, 219, 0.3)",
      icon: Flame,
      message: "Log a reading session today to ignite Day 1 of a brand new reading streak."
    }
  };

  const currentStatus = statusConfig[streakStatus] || statusConfig.inactive;
  const StatusIcon = currentStatus.icon;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px", marginTop: "24px" }}>
      {/* 1. Streak Status & 14-Day Visual Chain */}
      <GlassCard padding="24px">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            paddingBottom: "20px",
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)"
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "14px", maxWidth: "680px" }}>
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "14px",
                background: currentStatus.bg,
                border: `1px solid ${currentStatus.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}
            >
              <StatusIcon size={22} color={currentStatus.color} />
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <h3 style={{ fontSize: "1.12rem", fontWeight: 700, color: "#FFFFFF" }}>
                  Reading Streak Engine
                </h3>
                <span
                  style={{
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    padding: "3px 10px",
                    borderRadius: "99px",
                    background: currentStatus.bg,
                    border: `1px solid ${currentStatus.border}`,
                    color: currentStatus.color
                  }}
                >
                  {currentStatus.badge}
                </span>
              </div>
              <p style={{ fontSize: "0.86rem", color: "#94A3B8", marginTop: "4px", lineHeight: 1.5 }}>
                {currentStatus.message}
              </p>
            </div>
          </div>

          {streakStatus !== "active_today" && onLogToday && (
            <Button variant="primary" icon={Flame} onClick={onLogToday}>
              Log Today&apos;s Reading
            </Button>
          )}
        </div>

        {/* 14-Day Visual Chain */}
        <div style={{ marginTop: "20px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px",
              flexWrap: "wrap",
              gap: "8px"
            }}
          >
            <span
              style={{
                fontSize: "0.78rem",
                fontWeight: 600,
                color: "#94A3B8",
                textTransform: "uppercase",
                letterSpacing: "0.05em"
              }}
            >
              Last 14 Days Consistency Chain
            </span>
            <span style={{ fontSize: "0.8rem", color: "#A0BDDB", fontWeight: 600 }}>
              30-Day Consistency: {consistencyLast30Pct}% ({activeInLast30}/30 days)
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(48px, 1fr))",
              gap: "8px"
            }}
          >
            {recentChain.map((item) => (
              <div
                key={item.dateStr}
                onClick={() => onSelectDate && onSelectDate(item.dateStr)}
                title={`${formatReadableDate(item.dateStr)}: ${item.pages} pages`}
                style={{
                  padding: "10px 6px",
                  borderRadius: "12px",
                  background: item.active
                    ? "rgba(160, 189, 219, 0.22)"
                    : "rgba(8, 8, 19, 0.6)",
                  border: item.isToday
                    ? "1.5px solid #FFFFFF"
                    : item.active
                    ? "1px solid rgba(160, 189, 219, 0.5)"
                    : "1px solid rgba(255, 255, 255, 0.06)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "6px",
                  cursor: onSelectDate ? "pointer" : "default",
                  transition: "all 0.16s ease"
                }}
              >
                <span
                  style={{
                    fontSize: "0.72rem",
                    color: item.isToday ? "#A0BDDB" : "#94A3B8",
                    fontWeight: item.isToday ? 700 : 500
                  }}
                >
                  {item.dayNumber}
                </span>
                <div
                  style={{
                    width: "22px",
                    height: "22px",
                    borderRadius: "50%",
                    background: item.active ? "#A0BDDB" : "rgba(255, 255, 255, 0.05)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Flame
                    size={13}
                    color={item.active ? "#080813" : "#64748B"}
                  />
                </div>
                <span
                  style={{
                    fontSize: "0.68rem",
                    fontWeight: 600,
                    color: item.active ? "#FFFFFF" : "#64748B"
                  }}
                >
                  {item.active ? `${item.pages}p` : "—"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* 2. Personal Streak Records & Top Historical Runs */}
      <div className="grid-2col">
        {/* Personal Records Grid */}
        <GlassCard padding="24px">
          <div style={{ marginBottom: "18px" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#FFFFFF" }}>
              Personal Streak & Daily Records
            </h3>
            <p style={{ fontSize: "0.82rem", color: "#94A3B8", marginTop: "2px" }}>
              All-time reading milestones calculated from your verified sessions
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "12px"
            }}
          >
            <div
              style={{
                padding: "16px",
                borderRadius: "14px",
                background: "rgba(8, 8, 19, 0.65)",
                border: "1px solid rgba(255, 255, 255, 0.07)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#A0BDDB", marginBottom: "6px" }}>
                <Trophy size={16} />
                <span style={{ fontSize: "0.75rem", fontWeight: 600 }}>ALL-TIME LONGEST STREAK</span>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#FFFFFF" }}>
                {longestStreak} {longestStreak === 1 ? "day" : "days"}
              </div>
              <div style={{ fontSize: "0.76rem", color: "#94A3B8", marginTop: "4px" }}>
                {longestStreakStart
                  ? `${formatReadableDate(longestStreakStart, { shortMonth: true })} – ${formatReadableDate(longestStreakEnd, { shortMonth: true })}`
                  : "No streak recorded yet"}
              </div>
            </div>

            <div
              style={{
                padding: "16px",
                borderRadius: "14px",
                background: "rgba(8, 8, 19, 0.65)",
                border: "1px solid rgba(255, 255, 255, 0.07)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#A0BDDB", marginBottom: "6px" }}>
                <CalendarCheck size={16} />
                <span style={{ fontSize: "0.75rem", fontWeight: 600 }}>TOTAL ACTIVE DAYS</span>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#FFFFFF" }}>
                {totalActiveDays} {totalActiveDays === 1 ? "day" : "days"}
              </div>
              <div style={{ fontSize: "0.76rem", color: "#94A3B8", marginTop: "4px" }}>
                {currentStreak > 0 && currentStreakStart
                  ? `Current run started ${formatReadableDate(currentStreakStart, { shortMonth: true })}`
                  : "Lifetime active reading days"}
              </div>
            </div>

            <div
              style={{
                padding: "16px",
                borderRadius: "14px",
                background: "rgba(8, 8, 19, 0.65)",
                border: "1px solid rgba(255, 255, 255, 0.07)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#A0BDDB", marginBottom: "6px" }}>
                <Zap size={16} />
                <span style={{ fontSize: "0.75rem", fontWeight: 600 }}>MOST PAGES IN A DAY</span>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#FFFFFF" }}>
                {bestDayPages.pages} <span style={{ fontSize: "0.9rem" }}>pages</span>
              </div>
              <div style={{ fontSize: "0.76rem", color: "#94A3B8", marginTop: "4px" }}>
                {bestDayPages.dateStr
                  ? `Achieved on ${formatReadableDate(bestDayPages.dateStr, { shortMonth: true })}`
                  : "Log a session to set a record"}
              </div>
            </div>

            <div
              style={{
                padding: "16px",
                borderRadius: "14px",
                background: "rgba(8, 8, 19, 0.65)",
                border: "1px solid rgba(255, 255, 255, 0.07)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#A0BDDB", marginBottom: "6px" }}>
                <Clock size={16} />
                <span style={{ fontSize: "0.75rem", fontWeight: 600 }}>PEAK DAILY FOCUS TIME</span>
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#FFFFFF" }}>
                {bestDayMinutes.minutes} <span style={{ fontSize: "0.9rem" }}>mins</span>
              </div>
              <div style={{ fontSize: "0.76rem", color: "#94A3B8", marginTop: "4px" }}>
                {bestDayMinutes.dateStr
                  ? `Achieved on ${formatReadableDate(bestDayMinutes.dateStr, { shortMonth: true })}`
                  : "Log a session to set a record"}
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Top Streak Runs History */}
        <GlassCard padding="24px">
          <div style={{ marginBottom: "18px" }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#FFFFFF" }}>
              Top Streak History
            </h3>
            <p style={{ fontSize: "0.82rem", color: "#94A3B8", marginTop: "2px" }}>
              Your longest consecutive reading runs over time
            </p>
          </div>

          {streakHistory.length === 0 ? (
            <div
              style={{
                padding: "28px 16px",
                borderRadius: "14px",
                background: "rgba(8, 8, 19, 0.5)",
                border: "1px dashed rgba(160, 189, 219, 0.25)",
                textAlign: "center",
                color: "#94A3B8",
                fontSize: "0.86rem"
              }}
            >
              Your historical reading streaks will appear here once you log sessions.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {streakHistory.map((seg, idx) => (
                <div
                  key={`${seg.startDate}-${seg.endDate}`}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "12px",
                    background:
                      idx === 0
                        ? "rgba(160, 189, 219, 0.1)"
                        : "rgba(8, 8, 19, 0.65)",
                    border:
                      idx === 0
                        ? "1px solid rgba(160, 189, 219, 0.35)"
                        : "1px solid rgba(255, 255, 255, 0.07)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div
                      style={{
                        width: "30px",
                        height: "30px",
                        borderRadius: "8px",
                        background: idx === 0 ? "#A0BDDB" : "rgba(255, 255, 255, 0.06)",
                        color: idx === 0 ? "#080813" : "#CBD5E1",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: "0.8rem"
                      }}
                    >
                      #{idx + 1}
                    </div>
                    <div>
                      <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "#FFFFFF" }}>
                        {formatReadableDate(seg.startDate, { shortMonth: true })} —{" "}
                        {formatReadableDate(seg.endDate, { shortMonth: true })}
                      </div>
                      <div style={{ fontSize: "0.76rem", color: "#94A3B8" }}>
                        {seg.totalPages.toLocaleString()} total pages read during streak
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "5px 10px",
                      borderRadius: "99px",
                      background: "rgba(160, 189, 219, 0.14)",
                      color: "#A0BDDB",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      flexShrink: 0
                    }}
                  >
                    <Award size={14} />
                    <span>
                      {seg.length} {seg.length === 1 ? "day" : "days"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}