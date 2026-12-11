import { Suspense, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { WifiOff } from "lucide-react";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";
import SessionModal from "../modals/SessionModal";
import BookModal from "../modals/BookModal";
import EmptyState from "../ui/EmptyState";
import Skeleton from "../ui/Skeleton";
import { PROGRESS_TABS, isProgressPath } from "../../config/navigation";
import { createBookInFirestore } from "../../services/bookService";
import { useAuth } from "../../context/AuthContext";
import { useReading } from "../../context/ReadingContext";
import { useToast } from "../../context/ToastContext";

const CLOSED = { open: false, bookId: null };

export default function AppLayout() {
  const { user } = useAuth();
  const { loadingData, loadError, refreshReadingData } = useReading();
  const { showToast } = useToast();
  const { pathname } = useLocation();

  const [reading, setReading] = useState(CLOSED);
  const [addBookOpen, setAddBookOpen] = useState(false);

  const openReading = (bookId = null) => setReading({ open: true, bookId });
  const openAddBook = () => {
    setReading(CLOSED);
    setAddBookOpen(true);
  };

  const handleAddBook = async (form) => {
    await createBookInFirestore(user.uid, form);
    showToast({ title: "Book added", message: `"${form.title}" is now in My Books.` });
    await refreshReadingData();
  };

  return (
    <div className="app-shell">
      <Sidebar onAddReading={() => openReading()} />
      <MobileNav onAddReading={() => openReading()} />

      <main className="app-main">
        {isProgressPath(pathname) && (
          <nav className="sub-tabs" aria-label="My progress">
            {PROGRESS_TABS.map(({ path, label, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) => `sub-tab${isActive ? " is-active" : ""}`}
              >
                <Icon size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        )}

        {loadingData && loadError ? (
          <EmptyState
            icon={WifiOff}
            title="We couldn't load your books"
            description="Please check your internet connection. Your data is safe."
            actionLabel="Try again"
            onAction={refreshReadingData}
          />
        ) : (
          <Suspense fallback={<Skeleton height="320px" />}>
            <Outlet context={{ openReading, openAddBook }} />
          </Suspense>
        )}
      </main>

      <SessionModal
        isOpen={reading.open}
        onClose={() => setReading(CLOSED)}
        defaultBookId={reading.bookId}
        onAddBook={openAddBook}
      />
      <BookModal
        isOpen={addBookOpen}
        onClose={() => setAddBookOpen(false)}
        onSave={handleAddBook}
      />
    </div>
  );
}
