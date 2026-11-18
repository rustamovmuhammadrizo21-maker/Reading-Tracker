import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";
import {
  BookOpen,
  BookMarked,
  CheckCircle2,
  FileText,
  Clock,
  Flame,
  Plus,
  Sparkles,
  Target,
  Trophy,
  ArrowUpRight,
  Calendar
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useReading } from "../context/ReadingContext";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import Skeleton from "../components/ui/Skeleton";
import { formatReadableDate, getTodayStr } from "../utils/dateUtils";

export default function DashboardPage() {
  const { user, userProfile } = useAuth();
  const {
    books,
    sessions,
    goals,
    achievements,
    metrics,
    preferences,
    loadingData,
    getDailyChartSeries
  } = useReading();

  const navigate = useNavigate();
  const [chartRange, setChartRange] = useState(7); // 7 | 14 | 30 days

  const displayName =
    userProfile?.displayName ||
    user?.displayName ||
    (user?.email ? user.email.split("@")[0] : "Reader");

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  const chartData = useMemo(
    () => getDailyChartSeries(chartRange),
    [getDailyChartSeries, chartRange]
  );

  const currentlyReadingBooks = useMemo(
    () => books.filter((b) => b.status === "currently_reading").slice(0, 3),
    [books]
  );

  const recentSessions = useMemo(() => sessions.slice(0, 5), [sessions]);

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.isUnlocked).length,
    [achievements]
  );

  const formatReadingTime = (totalMins) => {
    const mins = Number(totalMins) || 0;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    return `${h}h ${m}m`;
  };

  if (loadingData) {
    return (
      <div>
        <div className="page-header">
          <Skeleton height="64px" width="320px" />
          <Skeleton height="44px" width="220px" />
        </div>
        <div className="kpi-grid">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} height="128px" />
          ))}
        </div>
        <div className="grid-2col">
          <Skeleton height="360px" />
          <Skeleton height="360px" />
        </div>
      </div>
    );
  }

  // Progress percentages for Daily, Weekly, Monthly, and Yearly targets
  const dailyGoal = Number(preferences?.dailyPageGoal) || 30;
  const weeklyGoal = Number(preferences?.weeklyPageGoal) || 210;
  const monthlyGoal = Number(preferences?.monthlyPageGoal) || 900;
  const yearlyBookGoal = Number(preferences?.yearlyBookGoal) || 20;

  const dailyPct = Math.min(100, Math.round((metrics.todayPages / dailyGoal) * 100));
  const weeklyPct = Math.min(100, Math.round((metrics.weeklyPages / weeklyGoal) * 100));
  const monthlyPct = Math.min(100, Math.round((metrics.monthlyPages / monthlyGoal) * 100));
  const yearlyPct = Math.min(
    100,
    Math.round((metrics.yearlyCompletedBooks / yearlyBookGoal) * 100)
  );

  const kpiCards = [
    {
      label: "Total Books",
      value: metrics.totalBooks,
      sub: `${metrics.wantToRead} in reading list`,
      icon: BookOpen,
      onClick: () => navigate("/library")
    },
    {
      label: "Currently Reading",
      value: metrics.currentlyReading,
      sub: "Active books in progress",
      icon: BookMarked,
      onClick: () => navigate("/library")
    },
    {
      label: "Completed Books",
      value: metrics.completedBooks,
      sub: `${metrics.yearlyCompletedBooks} finished this year`,
      icon: CheckCircle2,
      onClick: () => navigate("/library")
    },
    {
      label: "Total Pages Read",
      value: metrics.totalPagesRead.toLocaleString(),
      sub: `+${metrics.todayPages} pages today`,
      icon: FileText,
      onClick: () => navigate("/analytics")
    },
    {
      label: "Reading Time",
      value: formatReadingTime(metrics.totalMinutesRead),
      sub: `${metrics.totalMinutesRead.toLocaleString()} total mins`,
      icon: Clock,
      onClick: () => navigate("/sessions")
    },
    {
      label: "Current Streak",
      value: `${metrics.currentStreak} ${metrics.currentStreak === 1 ? "day" : "days"}`,
      sub: `Best record: ${metrics.longestStreak} days`,
      icon: Flame,
      onClick: () => navigate("/calendar")
    }
  ];

  return (
    <div>
      {/* 1. Personalized Welcome Header */}
      <div className="page-header">
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "0.78rem",
              color: "#A0BDDB",
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              marginBottom: "6px"
            }}
          >
            <Sparkles size={14} />
            <span>{formatReadableDate(getTodayStr())}</span>
          </div>
          <h1 className="page-title">
            {greeting}, {displayName}
          </h1>
          <p className="page-subtitle">
            {metrics.todayPages > 0
              ? `You have logged ${metrics.todayPages} pages today. Keep your ${metrics.currentStreak}-day streak alive!`
              : "Log a reading session today to advance your books and build your reading streak."}
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Button variant="secondary" icon={BookOpen} onClick={() => navigate("/library")}>
            Add Book
          </Button>
          <Button variant="primary" icon={Plus} onClick={() => navigate("/sessions")}>
            Log Session
          </Button>
        </div>
      </div>

      {/* 2. Interactive KPI Cards */}
      <div className="kpi-grid">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <GlassCard key={card.label} interactive onClick={card.onClick} padding="20px">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "12px"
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
                  {card.label}
                </span>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "rgba(160, 189, 219, 0.1)",
                    border: "1px solid rgba(160, 189, 219, 0.22)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Icon size={18} color="#A0BDDB" />
                </div>
              </div>
              <div
                style={{
                  fontSize: "1.85rem",
                  fontWeight: 700,
                  color: "#FFFFFF",
                  fontFamily: "'Plus Jakarta Sans', sans-serif"
                }}
              >
                {card.value}
              </div>
              <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "6px" }}>
                {card.sub}
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* 3. Daily Reading Activity Chart + Weekly/Monthly/Yearly Progress */}
      <div className="grid-2col" style={{ marginBottom: "24px" }}>
        {/* Daily Activity Chart */}
        <GlassCard padding="24px">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              marginBottom: "20px"
            }}
          >
            <div>
              <h3 style={{ fontSize: "1.12rem", fontWeight: 700, color: "#FFFFFF" }}>
                Daily Reading Activity
              </h3>
              <p style={{ fontSize: "0.82rem", color: "#94A3B8", marginTop: "2px" }}>
                Pages read per day across your recent reading sessions
              </p>
            </div>

            <div
              style={{
                display: "flex",
                gap: "6px",
                background: "rgba(8, 8, 19, 0.7)",
                padding: "4px",
                borderRadius: "10px",
                border: "1px solid rgba(255, 255, 255, 0.08)"
              }}
            >
              {[7, 14, 30].map((days) => (
                <button
                  key={days}
                  onClick={() => setChartRange(days)}
                  style={{
                    padding: "5px 10px",
                    borderRadius: "7px",
                    border: "none",
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    backgroundColor: chartRange === days ? "#A0BDDB" : "transparent",
                    color: chartRange === days ? "#080813" : "#94A3B8"
                  }}
                >
                  {days}D
                </button>
              ))}
            </div>
          </div>

          <div style={{ width: "100%", height: "270px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="frozenGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A0BDDB" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#A0BDDB" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="label"
                  stroke="#64748B"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#64748B"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#141414",
                    border: "1px solid rgba(160, 189, 219, 0.35)",
                    borderRadius: "12px",
                    color: "#FFFFFF",
                    fontSize: "0.84rem"
                  }}
                  formatter={(value, name) => [
                    name === "pages" ? `${value} pages` : `${value} mins`,
                    name === "pages" ? "Pages Read" : "Reading Time"
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="pages"
                  stroke="#A0BDDB"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#frozenGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Weekly, Monthly & Yearly Progress */}
        <GlassCard padding="24px">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "20px"
            }}
          >
            <div>
              <h3 style={{ fontSize: "1.12rem", fontWeight: 700, color: "#FFFFFF" }}>
                Reading Pace & Targets
              </h3>
              <p style={{ fontSize: "0.82rem", color: "#94A3B8", marginTop: "2px" }}>
                Live progress against your personal reading goals
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate("/goals")}>
              Configure
            </Button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {[
              {
                title: "Daily Target",
                current: metrics.todayPages,
                target: dailyGoal,
                unit: "pages",
                pct: dailyPct
              },
              {
                title: "Weekly Progress",
                current: metrics.weeklyPages,
                target: weeklyGoal,
                unit: "pages",
                pct: weeklyPct
              },
              {
                title: "Monthly Progress",
                current: metrics.monthlyPages,
                target: monthlyGoal,
                unit: "pages",
                pct: monthlyPct
              },
              {
                title: `${new Date().getFullYear()} Annual Book Goal`,
                current: metrics.yearlyCompletedBooks,
                target: yearlyBookGoal,
                unit: "books",
                pct: yearlyPct
              }
            ].map((item) => (
              <div key={item.title}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.86rem",
                    marginBottom: "7px"
                  }}
                >
                  <span style={{ fontWeight: 600, color: "#FFFFFF" }}>{item.title}</span>
                  <span style={{ color: "#A0BDDB", fontWeight: 600 }}>
                    {item.current} / {item.target} {item.unit} ({item.pct}%)
                  </span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: "9px",
                    borderRadius: "999px",
                    backgroundColor: "rgba(255, 255, 255, 0.07)",
                    overflow: "hidden"
                  }}
                >
                  <div
                    style={{
                      width: `${item.pct}%`,
                      height: "100%",
                      borderRadius: "999px",
                      background: "linear-gradient(90deg, #A0BDDB 0%, #d8e8f8 100%)",
                      transition: "width 0.4s ease"
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Active Custom Goals */}
          {goals.length > 0 && (
            <div
              style={{
                marginTop: "20px",
                paddingTop: "16px",
                borderTop: "1px solid rgba(255, 255, 255, 0.08)"
              }}
            >
              <div style={{ fontSize: "0.8rem", color: "#94A3B8", marginBottom: "8px" }}>
                ACTIVE CUSTOM GOALS ({goals.length})
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {goals.slice(0, 2).map((g) => (
                  <div
                    key={g.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.84rem",
                      padding: "8px 12px",
                      borderRadius: "10px",
                      background: "rgba(8, 8, 19, 0.65)",
                      border: "1px solid rgba(255, 255, 255, 0.06)"
                    }}
                  >
                    <span>{g.title}</span>
                    <span style={{ color: "#A0BDDB", fontWeight: 600 }}>
                      Target: {g.targetValue} {g.metric}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      {/* 4. Currently Reading + Recent Activity + Achievements Overview */}
      <div className="grid-equal">
        {/* Currently Reading Books */}
        <GlassCard padding="24px">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "18px"
            }}
          >
            <div>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>Currently Reading</h3>
              <p style={{ fontSize: "0.8rem", color: "#94A3B8" }}>
                Books actively on your nightstand
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate("/library")}>
              Library <ArrowUpRight size={15} />
            </Button>
          </div>

          {currentlyReadingBooks.length === 0 ? (
            <div
              style={{
                padding: "28px 16px",
                textAlign: "center",
                borderRadius: "14px",
                background: "rgba(8, 8, 19, 0.5)",
                border: "1px dashed rgba(160, 189, 219, 0.25)"
              }}
            >
              <p style={{ fontSize: "0.88rem", color: "#94A3B8", marginBottom: "12px" }}>
                No books marked as &ldquo;Currently Reading&rdquo; yet.
              </p>
              <Button variant="outline" size="sm" onClick={() => navigate("/library")}>
                Add or Select a Book
              </Button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {currentlyReadingBooks.map((book) => {
                const total = Math.max(1, Number(book.totalPages) || 1);
                const curr = Math.min(total, Number(book.currentPage) || 0);
                const pct = Math.round((curr / total) * 100);

                return (
                  <div
                    key={book.id}
                    style={{
                      padding: "14px",
                      borderRadius: "14px",
                      background: "rgba(8, 8, 19, 0.65)",
                      border: "1px solid rgba(255, 255, 255, 0.07)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "10px" }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.94rem", color: "#FFFFFF" }}>
                          {book.title}
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "#94A3B8" }}>{book.author}</div>
                      </div>
                      <span
                        style={{
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          color: "#A0BDDB",
                          alignSelf: "flex-start"
                        }}
                      >
                        {pct}%
                      </span>
                    </div>

                    <div
                      style={{
                        width: "100%",
                        height: "6px",
                        borderRadius: "99px",
                        background: "rgba(255, 255, 255, 0.08)",
                        overflow: "hidden"
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          background: "#A0BDDB"
                        }}
                      />
                    </div>

                    <div style={{ fontSize: "0.76rem", color: "#64748B" }}>
                      Page {curr} of {total}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* Recent Reading Sessions */}
        <GlassCard padding="24px">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "18px"
            }}
          >
            <div>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>Recent Activity</h3>
              <p style={{ fontSize: "0.8rem", color: "#94A3B8" }}>Latest logged reading sessions</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate("/sessions")}>
              All Sessions <ArrowUpRight size={15} />
            </Button>
          </div>

          {recentSessions.length === 0 ? (
            <div
              style={{
                padding: "28px 16px",
                textAlign: "center",
                borderRadius: "14px",
                background: "rgba(8, 8, 19, 0.5)",
                border: "1px dashed rgba(160, 189, 219, 0.25)"
              }}
            >
              <p style={{ fontSize: "0.88rem", color: "#94A3B8", marginBottom: "12px" }}>
                You haven&apos;t recorded any reading sessions yet.
              </p>
              <Button variant="outline" size="sm" onClick={() => navigate("/sessions")}>
                Log First Session
              </Button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {recentSessions.map((session) => (
                <div
                  key={session.id}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "12px",
                    background: "rgba(8, 8, 19, 0.65)",
                    border: "1px solid rgba(255, 255, 255, 0.07)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px"
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "#FFFFFF" }}>
                      {session.bookTitle || "Reading Session"}
                    </div>
                    <div
                      style={{
                        fontSize: "0.78rem",
                        color: "#94A3B8",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        marginTop: "2px"
                      }}
                    >
                      <Calendar size={12} />
                      <span>{formatReadableDate(session.dateStr, { shortMonth: true })}</span>
                      <span>•</span>
                      <span>{session.durationMinutes || 0} mins</span>
                    </div>
                  </div>
                  <div
                    style={{
                      padding: "5px 10px",
                      borderRadius: "8px",
                      background: "rgba(160, 189, 219, 0.12)",
                      color: "#A0BDDB",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      flexShrink: 0
                    }}
                  >
                    +{session.pagesRead}p
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Achievements Overview */}
        <GlassCard padding="24px">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "18px"
            }}
          >
            <div>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>Achievements</h3>
              <p style={{ fontSize: "0.8rem", color: "#94A3B8" }}>
                {unlockedCount} of {achievements.length} milestones unlocked
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate("/achievements")}>
              View All <ArrowUpRight size={15} />
            </Button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {achievements.slice(0, 4).map((ach) => (
              <div
                key={ach.key}
                style={{
                  padding: "12px 14px",
                  borderRadius: "12px",
                  background: ach.isUnlocked
                    ? "rgba(160, 189, 219, 0.1)"
                    : "rgba(8, 8, 19, 0.6)",
                  border: ach.isUnlocked
                    ? "1px solid rgba(160, 189, 219, 0.35)"
                    : "1px solid rgba(255, 255, 255, 0.06)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "10px",
                      background: ach.isUnlocked
                        ? "#A0BDDB"
                        : "rgba(255, 255, 255, 0.05)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0
                    }}
                  >
                    <Trophy
                      size={16}
                      color={ach.isUnlocked ? "#080813" : "#64748B"}
                    />
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: "0.88rem",
                        fontWeight: 600,
                        color: ach.isUnlocked ? "#FFFFFF" : "#CBD5E1"
                      }}
                    >
                      {ach.title}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "#94A3B8" }}>
                      {ach.currentValue} / {ach.targetValue} {ach.unit}
                    </div>
                  </div>
                </div>

                <span
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: ach.isUnlocked ? "#34D399" : "#A0BDDB"
                  }}
                >
                  {ach.isUnlocked ? "Unlocked" : `${ach.progressPct}%`}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}