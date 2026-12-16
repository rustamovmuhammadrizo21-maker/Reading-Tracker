import { Link, useLocation } from "react-router-dom";
import { Plus } from "lucide-react";
import { NAV_ITEMS } from "../../config/navigation";
import Button from "../ui/Button";
import ReadingLogo from "../ui/ReadingLogo";
import { useReading } from "../../context/ReadingContext";

export default function MobileNav({ onAddReading }) {
  const { pathname } = useLocation();
  const { metrics, preferences } = useReading();
  const dailyGoal = Math.max(1, Number(preferences?.dailyPageGoal) || 30);
  const todayProgress = (metrics.todayPages || 0) / dailyGoal;

  return (
    <>
      <header className="mobile-topbar">
        <div className="brand">
          <ReadingLogo size={32} progress={todayProgress} />
          <span className="brand-name">Reading Tracker</span>
        </div>
        <Button variant="primary" size="sm" icon={Plus} onClick={onAddReading}>
          Add reading
        </Button>
      </header>

      <nav className="mobile-bottomnav" aria-label="Main menu">
        {NAV_ITEMS.map(({ path, label, icon: Icon, paths }) => {
          const active = paths.includes(pathname);
          return (
            <Link
              key={path}
              to={path}
              className={`bottom-link${active ? " is-active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={22} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
