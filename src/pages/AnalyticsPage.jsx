import { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell
} from "recharts";
import {
  BarChart3,
  BookCheck,
  FileText,
  Clock,
  TrendingUp,
  Calendar,
  Award,
  Layers,
  Gauge
} from "lucide-react";
import { useReading } from "../context/ReadingContext";
import GlassCard from "../components/ui/GlassCard";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import {
  getLastNDaysDateStrings,
  parseLocalDate,
  formatReadableDate
} from "../utils/dateUtils";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];

const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function AnalyticsPage() {
  const { books, sessions, streakData, metrics, loadingData } = useReading();

  // Timeframe Filter: "weekly" | "monthly" | "yearly"
  const [timeframe, setTimeframe] = useState("weekly");
  // Chart Metric Toggle: "pages" | "minutes"
  const [chartMetric, setChartMetric] = useState("pages");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  // 1. Core Lifetime & Period Averages
  const overviewStats = useMemo(() => {
    const totalSessions = sessions.length;
    const activeDays = Math.max(1, streakData.totalActiveDays || 1);

    const avgPagesPerActiveDay =
      streakData.totalActiveDays > 0
        ? Math.round(metrics.totalPagesRead / activeDays)
        : 0;

    const avgMinutesPerSession =
      totalSessions > 0
        ? Math.round(metrics.totalMinutesRead / totalSessions)
        : 0;

    const avgPagesPerSession =
      totalSessions > 0
        ? Math.round(metrics.totalPagesRead / totalSessions)
        : 0;

    const readingVelocityPagesPerHour =
      metrics.totalMinutesRead > 0
        ? Math.round((metrics.totalPagesRead / metrics.totalMinutesRead) * 60)
        : 0;

    return {
      completedBooks: metrics.completedBooks,
      totalPagesRead: metrics.totalPagesRead,
      totalMinutesRead: metrics.totalMinutesRead,
      avgPagesPerActiveDay,
      avgMinutesPerSession,
      avgPagesPerSession,
      readingVelocityPagesPerHour,
      totalSessions
    };
  }, [sessions.length, streakData.totalActiveDays, metrics]);

  // 2. Time-Series Trend Data (Weekly = 7 days, Monthly = 30 days, Yearly = 12 months)
  const trendData = useMemo(() => {
    if (timeframe === "weekly" || timeframe === "monthly") {
      const daysCount = timeframe === "weekly" ? 7 : 30;
      const dateStrings = getLastNDaysDateStrings(daysCount);

      return dateStrings.map((dateStr) => {
        const dayInfo = streakData.dailyMap[dateStr] || {
          pages: 0,
          minutes: 0,
          sessionsCount: 0
        };
        const [, m, d] = dateStr.split("-");
        return {
          key: dateStr,
          label: `${MONTH_SHORT[Number(m) - 1]} ${Number(d)}`,
          pages: dayInfo.pages,
          minutes: dayInfo.minutes,
          sessions: dayInfo.sessionsCount
        };
      });
    }

    // Yearly: 12 months aggregation for selectedYear
    const monthsArray = MONTH_SHORT.map((name, idx) => ({
      key: `${selectedYear}-${String(idx + 1).padStart(2, "0")}`,
      label: name,
      pages: 0,
      minutes: 0,
      sessions: 0,
      booksCompleted: 0
    }));

    sessions.forEach((s) => {
      if (!s.dateStr || !s.dateStr.startsWith(String(selectedYear))) return;
      const monthIdx = Number(s.dateStr.split("-")[1]) - 1;
      if (monthsArray[monthIdx]) {
        monthsArray[monthIdx].pages += Number(s.pagesRead) || 0;
        monthsArray[monthIdx].minutes += Number(s.durationMinutes) || 0;
        monthsArray[monthIdx].sessions += 1;
      }
    });

    books.forEach((b) => {
      if (b.status === "completed" && b.completionDate?.startsWith(String(selectedYear))) {
        const monthIdx = Number(b.completionDate.split("-")[1]) - 1;
        if (monthsArray[monthIdx]) {
          monthsArray[monthIdx].booksCompleted += 1;
        }
      }
    });

    return monthsArray;
  }, [timeframe, selectedYear, streakData.dailyMap, sessions, books]);

  // Summary for the active timeframe
  const periodSummary = useMemo(() => {
    const totalPages = trendData.reduce((s, item) => s + (item.pages || 0), 0);
    const totalMinutes = trendData.reduce((s, item) => s + (item.minutes || 0), 0);
    const totalSessions = trendData.reduce((s, item) => s + (item.sessions || 0), 0);
    return { totalPages, totalMinutes, totalSessions };
  }, [trendData]);

  // 3. Most Productive Days of the Week (Mon - Sun)
  const weekdayPerformance = useMemo(() => {
    const buckets = WEEKDAY_NAMES.map((day) => ({
      day,
      pages: 0,
      minutes: 0,
      sessions: 0
    }));

    sessions.forEach((s) => {
      if (!s.dateStr) return;
      const dateObj = parseLocalDate(s.dateStr);
      const jsDay = dateObj.getDay(); // 0=Sun .. 6=Sat
      const idx = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon .. 6=Sun
      buckets[idx].pages += Number(s.pagesRead) || 0;
      buckets[idx].minutes += Number(s.durationMinutes) || 0;
      buckets[idx].sessions += 1;
    });

    let maxPages = 0;
    let bestWeekday = "—";
    buckets.forEach((b) => {
      if (b.pages > maxPages) {
        maxPages = b.pages;
        bestWeekday = b.day;
      }
    });

    return { buckets, bestWeekday, maxPages };
  }, [sessions]);

  // 4. Genre Breakdown from Personal Library
  const genreDistribution = useMemo(() => {
    const map = {};
    books.forEach((b) => {
      const g = b.genre || "General";
      if (!map[g]) {
        map[g] = { genre: g, count: 0, pagesRead: 0 };
      }
      map[g].count += 1;
      map[g].pagesRead += Number(b.currentPage) || 0;
    });

    return Object.values(map).sort((a, b) => b.pagesRead - a.pagesRead || b.count - a.count);
  }, [books]);

  // 5. Top 5 Most Productive Individual Dates
  const topReadingDates = useMemo(() => {
    return Object.values(streakData.dailyMap || {})
      .sort((a, b) => b.pages - a.pages || b.minutes - a.minutes)
      .slice(0, 5);
  }, [streakData.dailyMap]);

  const formatHoursMins = (totalMins) => {
    const mins = Number(totalMins) || 0;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  if (loadingData) {
    return (
      <div>
        <div className="page-header">
          <Skeleton height="56px" width="280px" />
          <Skeleton height="44px" width="240px" />
        </div>
        <div className="kpi-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} height="120px" />
          ))}
        </div>
        <div className="grid-2col">
          <Skeleton height="360px" />
          <Skeleton height="360px" />
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header & Timeframe Filters */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Reading Analytics</h1>
          <p className="page-subtitle">
            Deep performance insights, velocity trends, and productivity patterns from your reading data
          </p>
        </div>

        {/* Weekly / Monthly / Yearly Filter Pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            background: "rgba(20, 20, 20, 0.75)",
            padding: "5px",
            borderRadius: "14px",
            border: "1px solid rgba(255, 255, 255, 0.08)"
          }}
        >
          {[
            { id: "weekly", label: "Weekly (7D)" },
            { id: "monthly", label: "Monthly (30D)" },
            { id: "yearly", label: `Yearly (${selectedYear})` }
          ].map((tab) => {
            const active = timeframe === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setTimeframe(tab.id)}
                style={{
                  padding: "8px 14px",
                  borderRadius: "10px",
                  border: "none",
                  background: active ? "#A0BDDB" : "transparent",
                  color: active ? "#080813" : "#CBD5E1",
                  fontWeight: active ? 700 : 500,
                  fontSize: "0.84rem",
                  cursor: "pointer",
                  transition: "all 0.16s ease"
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6 Core Analytics KPI Cards */}
      <div className="kpi-grid">
        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.76rem", color: "#94A3B8", fontWeight: 600 }}>
              BOOKS COMPLETED
            </span>
            <BookCheck size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#FFFFFF" }}>
            {overviewStats.completedBooks}
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            Out of {books.length} total books in library
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.76rem", color: "#94A3B8", fontWeight: 600 }}>
              TOTAL PAGES READ
            </span>
            <FileText size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#FFFFFF" }}>
            {overviewStats.totalPagesRead.toLocaleString()}
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            {periodSummary.totalPages.toLocaleString()} pages in selected period
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.76rem", color: "#94A3B8", fontWeight: 600 }}>
              TOTAL READING TIME
            </span>
            <Clock size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#FFFFFF" }}>
            {formatHoursMins(overviewStats.totalMinutesRead)}
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            {overviewStats.totalMinutesRead.toLocaleString()} cumulative minutes
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.76rem", color: "#94A3B8", fontWeight: 600 }}>
              AVG PAGES / ACTIVE DAY
            </span>
            <TrendingUp size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#FFFFFF" }}>
            {overviewStats.avgPagesPerActiveDay} <span style={{ fontSize: "1rem" }}>pgs</span>
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            Across {streakData.totalActiveDays} active reading days
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.76rem", color: "#94A3B8", fontWeight: 600 }}>
              AVG TIME / SESSION
            </span>
            <Calendar size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#FFFFFF" }}>
            {overviewStats.avgMinutesPerSession} <span style={{ fontSize: "1rem" }}>mins</span>
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            ~{overviewStats.avgPagesPerSession} pages per session
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.76rem", color: "#94A3B8", fontWeight: 600 }}>
              READING VELOCITY
            </span>
            <Gauge size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700, color: "#FFFFFF" }}>
            {overviewStats.readingVelocityPagesPerHour}{" "}
            <span style={{ fontSize: "1rem" }}>pgs/hr</span>
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            Most productive on {weekdayPerformance.bestWeekday}
          </div>
        </GlassCard>
      </div>

      {sessions.length === 0 && books.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No Analytics Data Available Yet"
          description="Add books and record reading sessions to unlock interactive charts, velocity trends, and productivity analytics."
        />
      ) : (
        <>
          {/* Primary Performance Over Time Chart + Weekday Productivity */}
          <div className="grid-2col" style={{ marginBottom: "24px" }}>
            {/* Reading Performance Over Time */}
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
                    {timeframe === "weekly" && "Weekly Reading Activity Trend (Last 7 Days)"}
                    {timeframe === "monthly" && "Monthly Reading Performance (Last 30 Days)"}
                    {timeframe === "yearly" && `${selectedYear} Yearly Reading Statistics`}
                  </h3>
                  <p style={{ fontSize: "0.82rem", color: "#94A3B8", marginTop: "2px" }}>
                    {periodSummary.totalPages.toLocaleString()} pages •{" "}
                    {periodSummary.totalMinutes.toLocaleString()} mins across{" "}
                    {periodSummary.totalSessions} sessions
                  </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  {timeframe === "yearly" && (
                    <select
                      className="ui-select"
                      style={{ width: "auto", padding: "6px 10px", fontSize: "0.8rem" }}
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                    >
                      {[2024, 2025, 2026, 2027].map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  )}

                  <div
                    style={{
                      display: "flex",
                      gap: "4px",
                      background: "rgba(8, 8, 19, 0.75)",
                      padding: "4px",
                      borderRadius: "10px",
                      border: "1px solid rgba(255, 255, 255, 0.08)"
                    }}
                  >
                    {[
                      { key: "pages", label: "Pages" },
                      { key: "minutes", label: "Minutes" }
                    ].map((m) => (
                      <button
                        key={m.key}
                        onClick={() => setChartMetric(m.key)}
                        style={{
                          padding: "5px 10px",
                          borderRadius: "7px",
                          border: "none",
                          fontSize: "0.76rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          background: chartMetric === m.key ? "#A0BDDB" : "transparent",
                          color: chartMetric === m.key ? "#080813" : "#94A3B8"
                        }}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ width: "100%", height: "290px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="analyticsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#A0BDDB" stopOpacity={0.48} />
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
                      formatter={(val) => [
                        chartMetric === "pages" ? `${val} pages` : `${val} mins`,
                        chartMetric === "pages" ? "Pages Read" : "Reading Duration"
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey={chartMetric}
                      stroke="#A0BDDB"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#analyticsAreaGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* Most Productive Reading Days (By Weekday) */}
            <GlassCard padding="24px">
              <div style={{ marginBottom: "20px" }}>
                <h3 style={{ fontSize: "1.12rem", fontWeight: 700, color: "#FFFFFF" }}>
                  Most Productive Reading Days
                </h3>
                <p style={{ fontSize: "0.82rem", color: "#94A3B8", marginTop: "2px" }}>
                  Cumulative pages read by day of the week (Peak day:{" "}
                  <strong style={{ color: "#A0BDDB" }}>{weekdayPerformance.bestWeekday}</strong>)
                </p>
              </div>

              <div style={{ width: "100%", height: "290px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weekdayPerformance.buckets}
                    margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                      dataKey="day"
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
                      cursor={{ fill: "rgba(160, 189, 219, 0.06)" }}
                      contentStyle={{
                        backgroundColor: "#141414",
                        border: "1px solid rgba(160, 189, 219, 0.35)",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                        fontSize: "0.84rem"
                      }}
                      formatter={(val) => [`${val} pages`, "Total Pages"]}
                    />
                    <Bar dataKey="pages" radius={[8, 8, 0, 0]}>
                      {weekdayPerformance.buckets.map((entry) => (
                        <Cell
                          key={entry.day}
                          fill={
                            entry.day === weekdayPerformance.bestWeekday && entry.pages > 0
                              ? "#A0BDDB"
                              : "rgba(160, 189, 219, 0.35)"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          {/* Bottom Row: Genre Breakdown & Top Reading Dates */}
          <div className="grid-2col">
            {/* Genre & Category Breakdown */}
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
                  <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#FFFFFF" }}>
                    Reading Volume by Category
                  </h3>
                  <p style={{ fontSize: "0.82rem", color: "#94A3B8", marginTop: "2px" }}>
                    Distribution of books and pages across genres in your library
                  </p>
                </div>
                <Layers size={18} color="#A0BDDB" />
              </div>

              {genreDistribution.length === 0 ? (
                <p style={{ fontSize: "0.88rem", color: "#94A3B8" }}>
                  Add books to your library to see genre analytics.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  {genreDistribution.map((item) => {
                    const maxGenrePages = Math.max(
                      1,
                      genreDistribution[0]?.pagesRead || 1
                    );
                    const pct = Math.min(
                      100,
                      Math.round((item.pagesRead / maxGenrePages) * 100)
                    );

                    return (
                      <div key={item.genre}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: "0.86rem",
                            marginBottom: "6px"
                          }}
                        >
                          <span style={{ fontWeight: 600, color: "#FFFFFF" }}>
                            {item.genre}{" "}
                            <span style={{ color: "#64748B", fontWeight: 500 }}>
                              ({item.count} {item.count === 1 ? "book" : "books"})
                            </span>
                          </span>
                          <span style={{ color: "#A0BDDB", fontWeight: 700 }}>
                            {item.pagesRead.toLocaleString()} pages
                          </span>
                        </div>
                        <div
                          style={{
                            width: "100%",
                            height: "8px",
                            borderRadius: "99px",
                            background: "rgba(255, 255, 255, 0.07)",
                            overflow: "hidden"
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: "100%",
                              borderRadius: "99px",
                              background: "linear-gradient(90deg, #A0BDDB, #d6e6f7)"
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </GlassCard>

            {/* Top Productive Calendar Dates */}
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
                  <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#FFFFFF" }}>
                    Peak Reading Days Leaderboard
                  </h3>
                  <p style={{ fontSize: "0.82rem", color: "#94A3B8", marginTop: "2px" }}>
                    Your highest-volume single reading days on record
                  </p>
                </div>
                <Award size={18} color="#A0BDDB" />
              </div>

              {topReadingDates.length === 0 ? (
                <p style={{ fontSize: "0.88rem", color: "#94A3B8" }}>
                  No reading sessions logged yet.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {topReadingDates.map((day, idx) => (
                    <div
                      key={day.dateStr}
                      style={{
                        padding: "12px 14px",
                        borderRadius: "12px",
                        background:
                          idx === 0
                            ? "rgba(160, 189, 219, 0.12)"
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
                      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div
                          style={{
                            width: "30px",
                            height: "30px",
                            borderRadius: "8px",
                            background:
                              idx === 0 ? "#A0BDDB" : "rgba(255, 255, 255, 0.06)",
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
                          <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "#FFFFFF" }}>
                            {formatReadableDate(day.dateStr)}
                          </div>
                          <div style={{ fontSize: "0.76rem", color: "#94A3B8" }}>
                            {day.sessionsCount}{" "}
                            {day.sessionsCount === 1 ? "session" : "sessions"} • {day.minutes}{" "}
                            mins focus time
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          padding: "5px 10px",
                          borderRadius: "99px",
                          background: "rgba(160, 189, 219, 0.15)",
                          color: "#A0BDDB",
                          fontWeight: 700,
                          fontSize: "0.82rem"
                        }}
                      >
                        {day.pages} pages
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        </>
      )}
    </div>
  );
}