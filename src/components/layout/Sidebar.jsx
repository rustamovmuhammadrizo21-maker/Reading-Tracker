import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Plus, Flame } from "lucide-react";
import { NAV_ITEMS } from "../../config/navigation";
import { useAuth } from "../../context/AuthContext";
import { useReading } from "../../context/ReadingContext";
import Button from "../ui/Button";
import OwnerCredit from "../ui/OwnerCredit";
import ReadingLogo from "../ui/ReadingLogo";

export default function Sidebar({ onAddReading }) {
  const { user, userProfile, logout } = useAuth();
  const { metrics, preferences } = useReading();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const displayName = userProfile?.displayName || user?.displayName || "Reader";
  const streak = metrics.currentStreak;
  const dailyGoal = Math.max(1, Number(preferences?.dailyPageGoal) || 30);
  const todayProgress = (metrics.todayPages || 0) / dailyGoal;

  const handleLogout = async () => {
    await logout();
    navigate("/auth");
  };

  return (
    <aside className="app-sidebar">
      <div>
        <div className="brand">
          <ReadingLogo size={36} progress={todayProgress} />
          <span className="brand-name">Reading Tracker</span>
        </div>

        <Button variant="primary" size="lg" fullWidth icon={Plus} onClick={onAddReading}>
          Add reading
        </Button>

        <nav className="side-nav" aria-label="Main menu">
          {NAV_ITEMS.map(({ path, label, icon: Icon, paths }) => {
            const active = paths.includes(pathname);
            return (
              <Link
                key={path}
                to={path}
                className={`side-link${active ? " is-active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={19} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="side-footer">
        <OwnerCredit compact />
        <Link to="/calendar" className="side-streak">
          <Flame size={17} />
          <span>{streak > 0 ? `${streak} ${streak === 1 ? "day" : "days"} in a row` : "Read today to start a streak"}</span>
        </Link>
        <div className="side-user">
          <span className="truncate" title={user?.email}>{displayName}</span>
          <button type="button" className="text-btn" onClick={handleLogout}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
