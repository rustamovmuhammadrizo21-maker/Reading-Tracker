import { useState, useMemo } from "react";
import {
  Trophy,
  Award,
  BookCheck,
  Crown,
  FileText,
  Sparkles,
  Flame,
  Zap,
  Compass,
  Library,
  Layers,
  Clock,
  Lock,
  CheckCircle2,
  Calendar,
  Target
} from "lucide-react";
import { useReading } from "../context/ReadingContext";
import GlassCard from "../components/ui/GlassCard";
import Skeleton from "../components/ui/Skeleton";
import { formatReadableDate } from "../utils/dateUtils";

const ICON_MAP = {
  BookCheck,
  Award,
  Crown,
  FileText,
  Sparkles,
  Flame,
  Zap,
  Compass,
  Library,
  Layers,
  Clock,
  Trophy
};

export default function AchievementsPage() {
  const { achievements, masteryStatus, loadingData } = useReading();

  // Filter states
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "unlocked" | "locked"
  const [categoryFilter, setCategoryFilter] = useState("all");

  const categories = useMemo(() => {
    const unique = Array.from(new Set(achievements.map((a) => a.category)));
    return ["all", ...unique];
  }, [achievements]);

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.isUnlocked).length,
    [achievements]
  );

  const overallCompletionPct = useMemo(() => {
    if (achievements.length === 0) return 0;
    return Math.round((unlockedCount / achievements.length) * 100);
  }, [unlockedCount, achievements.length]);

  // Closest locked milestone to completion
  const nextMilestone = useMemo(() => {
    const locked = achievements.filter((a) => !a.isUnlocked);
    if (locked.length === 0) return null;
    return [...locked].sort((a, b) => b.progressPct - a.progressPct)[0];
  }, [achievements]);

  const filteredAchievements = useMemo(() => {
    return achievements.filter((ach) => {
      if (statusFilter === "unlocked" && !ach.isUnlocked) return false;
      if (statusFilter === "locked" && ach.isUnlocked) return false;
      if (categoryFilter !== "all" && ach.category !== categoryFilter) return false;
      return true;
    });
  }, [achievements, statusFilter, categoryFilter]);

  if (loadingData) {
    return (
      <div>
        <div className="page-header">
          <Skeleton height="56px" width="280px" />
          <Skeleton height="44px" width="200px" />
        </div>
        <Skeleton height="160px" style={{ marginBottom: "24px" }} />
        <div className="grid-equal">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} height="190px" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Achievements & Milestones</h1>
          <p className="page-subtitle">
            Track your reading mastery, unlocked honors, and progress toward long-term literary milestones
          </p>
        </div>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "10px",
            padding: "10px 16px",
            borderRadius: "14px",
            background: "rgba(160, 189, 219, 0.1)",
            border: "1px solid rgba(160, 189, 219, 0.3)"
          }}
        >
          <Trophy size={18} color="#A0BDDB" />
          <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "#FFFFFF" }}>
            {unlockedCount} / {achievements.length} Unlocked ({overallCompletionPct}%)
          </span>
        </div>
      </div>

      {/* Top Executive Mastery Card & Next Milestone Spotlight */}
      <div className="grid-2col" style={{ marginBottom: "28px" }}>
        {/* Reader Mastery Rank */}
        <GlassCard padding="24px">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "16px",
              flexWrap: "wrap",
              marginBottom: "18px"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div
                style={{
                  width: "54px",
                  height: "54px",
                  borderRadius: "16px",
                  background: "linear-gradient(135deg, #A0BDDB 0%, #6f95bd 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 10px 26px rgba(160, 189, 219, 0.28)"
                }}
              >
                <Crown size={26} color="#080813" />
              </div>
              <div>
                <div
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    color: "#A0BDDB",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em"
                  }}
                >
                  Reader Mastery • Tier {masteryStatus?.level || 1}
                </div>
                <h2 style={{ fontSize: "1.45rem", fontWeight: 700, color: "#FFFFFF", marginTop: "2px" }}>
                  {masteryStatus?.title || "Initiate Reader"}
                </h2>
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "0.76rem", color: "#94A3B8" }}>MASTERY POINTS</div>
              <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#A0BDDB" }}>
                {masteryStatus?.earnedPoints?.toLocaleString() || 0}{" "}
                <span style={{ fontSize: "0.85rem", color: "#64748B", fontWeight: 500 }}>
                  / {masteryStatus?.totalPossiblePoints?.toLocaleString() || 0} XP
                </span>
              </div>
            </div>
          </div>

          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "0.82rem",
                marginBottom: "8px"
              }}
            >
              <span style={{ color: "#CBD5E1", fontWeight: 500 }}>
                Progress toward next mastery tier
              </span>
              <span style={{ color: "#A0BDDB", fontWeight: 700 }}>
                {masteryStatus?.tierProgress || 0}%
              </span>
            </div>
            <div
              style={{
                width: "100%",
                height: "9px",
                borderRadius: "99px",
                background: "rgba(255, 255, 255, 0.08)",
                overflow: "hidden"
              }}
            >
              <div
                style={{
                  width: `${masteryStatus?.tierProgress || 0}%`,
                  height: "100%",
                  borderRadius: "99px",
                  background: "linear-gradient(90deg, #A0BDDB, #d6e6f7)",
                  transition: "width 0.4s ease"
                }}
              />
            </div>
          </div>
        </GlassCard>

        {/* Next Milestone Spotlight */}
        <GlassCard padding="24px">
          {nextMilestone ? (
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
              <div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "10px"
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      color: "#A0BDDB",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em"
                    }}
                  >
                    <Target size={14} />
                    <span>Next Milestone in Reach</span>
                  </span>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      padding: "3px 8px",
                      borderRadius: "99px",
                      background: "rgba(160, 189, 219, 0.12)",
                      color: "#A0BDDB",
                      fontWeight: 600
                    }}
                  >
                    +{nextMilestone.points} XP
                  </span>
                </div>

                <h3 style={{ fontSize: "1.18rem", fontWeight: 700, color: "#FFFFFF" }}>
                  {nextMilestone.title}
                </h3>
                <p style={{ fontSize: "0.85rem", color: "#94A3B8", marginTop: "4px", lineHeight: 1.5 }}>
                  {nextMilestone.description}
                </p>
              </div>

              <div style={{ marginTop: "16px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.82rem",
                    marginBottom: "6px"
                  }}
                >
                  <span style={{ color: "#FFFFFF", fontWeight: 600 }}>
                    {nextMilestone.currentValue.toLocaleString()} /{" "}
                    {nextMilestone.targetValue.toLocaleString()} {nextMilestone.unit}
                  </span>
                  <span style={{ color: "#A0BDDB", fontWeight: 700 }}>
                    {nextMilestone.progressPct}%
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
                      width: `${nextMilestone.progressPct}%`,
                      height: "100%",
                      borderRadius: "99px",
                      background: "#A0BDDB"
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                gap: "8px"
              }}
            >
              <Trophy size={28} color="#34D399" />
              <h3 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#FFFFFF" }}>
                All Milestones Unlocked!
              </h3>
              <p style={{ fontSize: "0.85rem", color: "#94A3B8" }}>
                You have achieved every single reading milestone in the catalog.
              </p>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Filter Bar */}
      <GlassCard padding="16px 20px" style={{ marginBottom: "24px" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px"
          }}
        >
          {/* Status Pills */}
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {[
              { id: "all", label: `All (${achievements.length})` },
              { id: "unlocked", label: `Unlocked (${unlockedCount})` },
              {
                id: "locked",
                label: `In Progress (${achievements.length - unlockedCount})`
              }
            ].map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "10px",
                    border: active
                      ? "1px solid #A0BDDB"
                      : "1px solid rgba(255, 255, 255, 0.08)",
                    background: active ? "#A0BDDB" : "rgba(8, 8, 19, 0.65)",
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

          {/* Category Dropdown */}
          <select
            className="ui-select"
            style={{ width: "auto", minWidth: "185px" }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "all" ? "All Categories" : cat}
              </option>
            ))}
          </select>
        </div>
      </GlassCard>

      {/* Achievements Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
          gap: "20px"
        }}
      >
        {filteredAchievements.map((ach) => {
          const IconComponent = ICON_MAP[ach.iconName] || Trophy;
          const unlocked = ach.isUnlocked;

          return (
            <GlassCard
              key={ach.key}
              interactive
              padding="22px"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "18px",
                background: unlocked
                  ? "linear-gradient(160deg, rgba(160, 189, 219, 0.13) 0%, rgba(20, 20, 20, 0.72) 100%)"
                  : "rgba(20, 20, 20, 0.55)",
                border: unlocked
                  ? "1px solid rgba(160, 189, 219, 0.42)"
                  : "1px solid rgba(255, 255, 255, 0.07)"
              }}
            >
              <div>
                {/* Top Icon & Status Badge */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: "12px",
                    marginBottom: "14px"
                  }}
                >
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "14px",
                      background: unlocked
                        ? "#A0BDDB"
                        : "rgba(255, 255, 255, 0.05)",
                      border: unlocked
                        ? "1px solid #A0BDDB"
                        : "1px solid rgba(255, 255, 255, 0.08)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: unlocked
                        ? "0 8px 22px rgba(160, 189, 219, 0.28)"
                        : "none"
                    }}
                  >
                    <IconComponent
                      size={22}
                      color={unlocked ? "#080813" : "#64748B"}
                    />
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "4px 10px",
                        borderRadius: "99px",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        background: unlocked
                          ? "rgba(52, 211, 153, 0.14)"
                          : "rgba(255, 255, 255, 0.05)",
                        color: unlocked ? "#34D399" : "#94A3B8",
                        border: unlocked
                          ? "1px solid rgba(52, 211, 153, 0.35)"
                          : "1px solid rgba(255, 255, 255, 0.08)"
                      }}
                    >
                      {unlocked ? (
                        <>
                          <CheckCircle2 size={12} />
                          <span>Unlocked</span>
                        </>
                      ) : (
                        <>
                          <Lock size={12} />
                          <span>Locked</span>
                        </>
                      )}
                    </span>

                    <span style={{ fontSize: "0.72rem", color: "#A0BDDB", fontWeight: 600 }}>
                      +{ach.points} XP • {ach.category}
                    </span>
                  </div>
                </div>

                {/* Title & Description */}
                <h3
                  style={{
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    color: unlocked ? "#FFFFFF" : "#CBD5E1",
                    marginBottom: "6px"
                  }}
                >
                  {ach.title}
                </h3>
                <p style={{ fontSize: "0.85rem", color: "#94A3B8", lineHeight: 1.5 }}>
                  {ach.description}
                </p>
              </div>

              {/* Progress Bar & Unlock Date Footer */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.8rem",
                    marginBottom: "6px"
                  }}
                >
                  <span style={{ color: "#CBD5E1", fontWeight: 600 }}>
                    {ach.currentValue.toLocaleString()} / {ach.targetValue.toLocaleString()}{" "}
                    {ach.unit}
                  </span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: unlocked ? "#34D399" : "#A0BDDB"
                    }}
                  >
                    {ach.progressPct}%
                  </span>
                </div>

                <div
                  style={{
                    width: "100%",
                    height: "7px",
                    borderRadius: "99px",
                    background: "rgba(255, 255, 255, 0.08)",
                    overflow: "hidden",
                    marginBottom: "10px"
                  }}
                >
                  <div
                    style={{
                      width: `${ach.progressPct}%`,
                      height: "100%",
                      borderRadius: "99px",
                      background: unlocked
                        ? "#34D399"
                        : "linear-gradient(90deg, #A0BDDB, #d6e6f7)",
                      transition: "width 0.35s ease"
                    }}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "0.75rem",
                    color: "#64748B",
                    paddingTop: "8px",
                    borderTop: "1px solid rgba(255, 255, 255, 0.06)"
                  }}
                >
                  {unlocked ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: "#A0BDDB" }}>
                      <Calendar size={12} />
                      <span>
                        Unlocked {ach.unlockedAt ? formatReadableDate(ach.unlockedAt) : "Recently"}
                      </span>
                    </span>
                  ) : (
                    <span>
                      {ach.remainingValue.toLocaleString()} more {ach.unit} to unlock
                    </span>
                  )}
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}