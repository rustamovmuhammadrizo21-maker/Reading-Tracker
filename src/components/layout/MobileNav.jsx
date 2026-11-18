import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  LayoutDashboard,
  Library,
  Calendar,
  BarChart3,
  Menu,
  X,
  Plus,
  Flame,
  LogOut
} from "lucide-react";
import { NAV_ITEMS } from "./Sidebar";
import { useAuth } from "../../context/AuthContext";
import { useReading } from "../../context/ReadingContext";

export default function MobileNav({ onQuickLogSession }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { userProfile, logout } = useAuth();
  const { metrics } = useReading();
  const navigate = useNavigate();

  const currentStreak = metrics?.currentStreak ?? userProfile?.stats?.currentStreak ?? 0;

  const primaryTabs = [
    { path: "/dashboard", label: "Home", icon: LayoutDashboard },
    { path: "/library", label: "Library", icon: Library },
    { path: "/calendar", label: "Calendar", icon: Calendar },
    { path: "/analytics", label: "Analytics", icon: BarChart3 }
  ];

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout();
    navigate("/auth");
  };

  return (
    <>
      <header className="mobile-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "34px",
              height: "34px",
              borderRadius: "10px",
              backgroundColor: "#A0BDDB",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <BookOpen size={18} color="#080813" />
          </div>
          <span style={{ fontWeight: 700, fontSize: "1rem", color: "#FFFFFF" }}>
            Reading Tracker
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            onClick={() => navigate("/calendar")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "5px",
              padding: "6px 10px",
              borderRadius: "99px",
              background: "rgba(160, 189, 219, 0.12)",
              border: "1px solid rgba(160, 189, 219, 0.25)",
              color: "#A0BDDB",
              fontSize: "0.78rem",
              fontWeight: 700,
              cursor: "pointer"
            }}
          >
            <Flame size={14} />
            <span>{currentStreak}d</span>
          </div>

          <button
            onClick={onQuickLogSession}
            style={{
              padding: "7px 12px",
              borderRadius: "10px",
              background: "#A0BDDB",
              color: "#080813",
              border: "none",
              fontWeight: 700,
              fontSize: "0.8rem",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              cursor: "pointer"
            }}
          >
            <Plus size={15} />
            <span>Log</span>
          </button>
        </div>
      </header>

      <nav className="mobile-bottomnav">
        {primaryTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              style={({ isActive }) => ({
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
                textDecoration: "none",
                color: isActive ? "#A0BDDB" : "#64748B",
                fontSize: "0.72rem",
                fontWeight: isActive ? 600 : 500,
                padding: "6px 12px"
              })}
            >
              <Icon size={20} />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}

        <button
          onClick={() => setDrawerOpen(true)}
          style={{
            background: "none",
            border: "none",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "4px",
            color: drawerOpen ? "#A0BDDB" : "#64748B",
            fontSize: "0.72rem",
            fontWeight: 500,
            padding: "6px 12px",
            cursor: "pointer"
          }}
        >
          <Menu size={20} />
          <span>More</span>
        </button>
      </nav>

      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(8, 8, 19, 0.8)",
            backdropFilter: "blur(8px)",
            zIndex: 100
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              bottom: 0,
              width: "280px",
              backgroundColor: "#141414",
              borderLeft: "1px solid rgba(255, 255, 255, 0.1)",
              padding: "24px 18px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between"
            }}
          >
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "20px"
                }}
              >
                <span style={{ fontWeight: 700, color: "#FFFFFF" }}>All Modules</span>
                <button
                  onClick={() => setDrawerOpen(false)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#94A3B8",
                    cursor: "pointer"
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setDrawerOpen(false)}
                      style={({ isActive }) => ({
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        padding: "11px 14px",
                        borderRadius: "12px",
                        textDecoration: "none",
                        fontSize: "0.9rem",
                        fontWeight: isActive ? 600 : 500,
                        color: isActive ? "#080813" : "#CBD5E1",
                        backgroundColor: isActive ? "#A0BDDB" : "transparent"
                      })}
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleLogout}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "12px",
                background: "rgba(248, 113, 113, 0.12)",
                border: "1px solid rgba(248, 113, 113, 0.3)",
                color: "#F87171",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                cursor: "pointer"
              }}
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}