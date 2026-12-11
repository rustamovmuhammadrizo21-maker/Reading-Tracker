import { Link, useLocation } from "react-router-dom";
import { BookOpen, Plus } from "lucide-react";
import { NAV_ITEMS } from "../../config/navigation";
import Button from "../ui/Button";

export default function MobileNav({ onAddReading }) {
  const { pathname } = useLocation();

  return (
    <>
      <header className="mobile-topbar">
        <div className="brand">
          <span className="brand-logo"><BookOpen size={18} /></span>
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
