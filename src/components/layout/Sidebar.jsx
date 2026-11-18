import { NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  LayoutDashboard,
  Library,
  Clock,
  Calendar,
  Target,
  BarChart3,
  Trophy,
  User,
  LogOut,
  PlusCircle,
  Flame
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useReading } from "../../context/ReadingContext";
import Button from "../ui/Button";

export const NAV_ITEMS = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/library", label: "My Library", icon: Library },
  { path: "/sessions", label: "Reading Sessions", icon: Clock },
  { path: "/calendar", label: "Calendar", icon: Calendar },
  { path: "/goals", label: "Reading Goals", icon: Target },
  { path: "/analytics", label: "Analytics", icon: BarChart3 },
  { path: "/achievements", label: "Achievements", icon: Trophy },
  { path: "/profile", label: "Profile & Settings", icon: User }
];

export default function Sidebar({ onQuickLogSession }) {
  const { user, userProfile, logout } = useAuth();
  const { metrics } = useReading();
  const navigate = useNavigate();

  const currentStreak = metrics?.currentStreak ?? userProfile?.stats?.currentStreak ?? 0;
  const displayName = userProfile?.displayName || user?.displayName || "Reader";

  const handleLogout = async () => {
    await logout();
    navigate("/auth");
  };

  return (
    <aside className="app-sidebar">
      <div>
        {/* Brand Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "4px 8px 20px",
            borderBottom: "1px solid rgba(255, 255, 255, 0.07)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "11px",
                backgroundColor: "#A0BDDB",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 6px 18px rgba(160, 189, 219, 0.28)"
              }}
            >
              <BookOpen size={20} color="#080813" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: "1.05rem", color: "#FFFFFF" }}>
                Reading Tracker
              </div>
              <div style={{ fontSize: "0.68rem", color: "#A0BDDB", letterSpacing: "0.1em" }}>
                PREMIUM EDITION
              </div>
            </div>
          </div>
        </div>

        {/* Quick Log Session CTA */}
        <div style={{ margin: "18px 0" }}>
          <Button
            variant="primary"
            fullWidth
            icon={PlusCircle}
            onClick={onQuickLogSession}
          >
            Log Reading Session
          </Button>
        </div>

        {/* Navigation Links */}
        <nav style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                style={({ isActive }) => ({
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "11px 14px",
                  borderRadius: "12px",
                  textDecoration: "none",
                  fontSize: "0.9rem",
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? "#080813" : "#94A3B8",
                  backgroundColor: isActive ? "#A0BDDB" : "transparent",
                  boxShadow: isActive ? "0 6px 20px rgba(160, 189, 219, 0.22)" : "none",
                  transition: "all 0.16s ease"
                })}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer User Card & Streak */}
      <div
        style={{
          paddingTop: "16px",
          borderTop: "1px solid rgba(255, 255, 255, 0.08)",
          display: "flex",
          flexDirection: "column",
          gap: "12px"
        }}
      >
        <div
          onClick={() => navigate("/calendar")}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 12px",
            borderRadius: "12px",
            background: "rgba(160, 189, 219, 0.08)",
            border: "1px solid rgba(160, 189, 219, 0.2)",
            cursor: "pointer"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Flame size={17} color="#A0BDDB" />
            <span style={{ fontSize: "0.82rem", color: "#CBD5E1", fontWeight: 500 }}>
              Active Streak
            </span>
          </div>
          <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "#A0BDDB" }}>
            {currentStreak} {currentStreak === 1 ? "day" : "days"}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px"
          }}
        >
          <div style={{ overflow: "hidden" }}>
            <div
              style={{
                fontSize: "0.88rem",
                fontWeight: 600,
                color: "#FFFFFF",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
              }}
            >
              {displayName}
            </div>
            <div
              style={{
                fontSize: "0.75rem",
                color: "#64748B",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
              }}
            >
              {user?.email}
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Sign Out"
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "rgba(248, 113, 113, 0.1)",
              border: "1px solid rgba(248, 113, 113, 0.25)",
              color: "#F87171",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}