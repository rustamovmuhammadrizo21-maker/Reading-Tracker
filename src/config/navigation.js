import {
  Home,
  Library,
  TrendingUp,
  Settings,
  BarChart3,
  Calendar,
  History,
  Target,
  Trophy
} from "lucide-react";

/** Pages grouped under "My Progress" — shown as tabs at the top of each one. */
export const PROGRESS_TABS = [
  { path: "/analytics", label: "Statistics", icon: BarChart3 },
  { path: "/calendar", label: "Calendar", icon: Calendar },
  { path: "/sessions", label: "History", icon: History },
  { path: "/goals", label: "Goals", icon: Target },
  { path: "/achievements", label: "Awards", icon: Trophy }
];

const PROGRESS_PATHS = PROGRESS_TABS.map((tab) => tab.path);

/** The only four items in the menu. `paths` lists every page the item covers. */
export const NAV_ITEMS = [
  { path: "/dashboard", label: "Home", icon: Home, paths: ["/dashboard"] },
  { path: "/library", label: "My Books", icon: Library, paths: ["/library"] },
  { path: "/analytics", label: "My Progress", icon: TrendingUp, paths: PROGRESS_PATHS },
  { path: "/profile", label: "Settings", icon: Settings, paths: ["/profile"] }
];

export const isProgressPath = (pathname) => PROGRESS_PATHS.includes(pathname);
