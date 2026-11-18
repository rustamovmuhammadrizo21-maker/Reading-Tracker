import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";
import SessionModal from "../modals/SessionModal";

export default function AppLayout() {
  const [quickSessionOpen, setQuickSessionOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar onQuickLogSession={() => setQuickSessionOpen(true)} />
      <MobileNav onQuickLogSession={() => setQuickSessionOpen(true)} />
      <main className="app-main">
        <Outlet />
      </main>

      <SessionModal
        isOpen={quickSessionOpen}
        onClose={() => setQuickSessionOpen(false)}
      />
    </div>
  );
}