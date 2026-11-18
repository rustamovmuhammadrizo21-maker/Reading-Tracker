import { useState, useMemo } from "react";
import {
  Clock,
  Plus,
  Search,
  BookOpen,
  FileText,
  Gauge,
  Calendar,
  Edit3,
  Trash2
} from "lucide-react";
import { useReading } from "../context/ReadingContext";
import { useToast } from "../context/ToastContext";
import { deleteReadingSession } from "../services/sessionService";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Skeleton from "../components/ui/Skeleton";
import SessionModal from "../components/modals/SessionModal";
import { formatReadableDate } from "../utils/dateUtils";

export default function SessionsPage() {
  const { books, sessions, loadingData, refreshReadingData } = useReading();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [bookFilter, setBookFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest"); // newest | oldest | pages | duration

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [deletingSession, setDeletingSession] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Summary KPIs
  const sessionStats = useMemo(() => {
    const totalSessions = sessions.length;
    const totalPages = sessions.reduce((s, item) => s + (Number(item.pagesRead) || 0), 0);
    const totalMinutes = sessions.reduce((s, item) => s + (Number(item.durationMinutes) || 0), 0);
    const avgPagesPerHour =
      totalMinutes > 0 ? Math.round((totalPages / totalMinutes) * 60) : 0;

    return {
      totalSessions,
      totalPages,
      totalMinutes,
      avgPagesPerHour
    };
  }, [sessions]);

  // Filtered and Sorted Sessions
  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return sessions
      .filter((s) => {
        if (bookFilter !== "all" && s.bookId !== bookFilter) return false;
        if (q) {
          const matchTitle = (s.bookTitle || "").toLowerCase().includes(q);
          const matchNotes = (s.notes || "").toLowerCase().includes(q);
          const matchDate = (s.dateStr || "").includes(q);
          if (!matchTitle && !matchNotes && !matchDate) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "oldest") {
          return (a.dateStr || "").localeCompare(b.dateStr || "");
        }
        if (sortBy === "pages") {
          return (Number(b.pagesRead) || 0) - (Number(a.pagesRead) || 0);
        }
        if (sortBy === "duration") {
          return (Number(b.durationMinutes) || 0) - (Number(a.durationMinutes) || 0);
        }
        if (b.dateStr !== a.dateStr) {
          return (b.dateStr || "").localeCompare(a.dateStr || "");
        }
        return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      });
  }, [sessions, bookFilter, searchQuery, sortBy]);

  const handleOpenNew = () => {
    setEditingSession(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (session) => {
    setEditingSession(session);
    setModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingSession) return;
    setDeleteLoading(true);
    try {
      const associatedBook = books.find((b) => b.id === deletingSession.bookId) || null;
      await deleteReadingSession(deletingSession, associatedBook);
      showToast({
        title: "Session Deleted",
        message: "Reading session removed and book progress adjusted.",
        type: "info"
      });
      setDeletingSession(null);
      await refreshReadingData();
    } catch (err) {
      showToast({
        title: "Delete Failed",
        message: err.message || "Could not delete reading session.",
        type: "error"
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  const formatDuration = (mins) => {
    const m = Number(mins) || 0;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return h > 0 ? `${h}h ${rem}m` : `${rem}m`;
  };

  if (loadingData) {
    return (
      <div>
        <div className="page-header">
          <Skeleton height="56px" width="280px" />
          <Skeleton height="44px" width="180px" />
        </div>
        <div className="kpi-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} height="115px" />
          ))}
        </div>
        <Skeleton height="320px" />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Reading Sessions</h1>
          <p className="page-subtitle">
            Log daily reading sessions to automatically update book progress, streaks, and analytics
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={handleOpenNew}>
          Log Reading Session
        </Button>
      </div>

      {/* KPI Summary Cards */}
      <div className="kpi-grid">
        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.78rem", color: "#94A3B8", fontWeight: 600 }}>
              TOTAL SESSIONS
            </span>
            <BookOpen size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>
            {sessionStats.totalSessions}
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            Recorded reading logs
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.78rem", color: "#94A3B8", fontWeight: 600 }}>
              PAGES LOGGED
            </span>
            <FileText size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>
            {sessionStats.totalPages.toLocaleString()}
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            Across all sessions
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.78rem", color: "#94A3B8", fontWeight: 600 }}>
              TOTAL FOCUS TIME
            </span>
            <Clock size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>
            {formatDuration(sessionStats.totalMinutes)}
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            {sessionStats.totalMinutes.toLocaleString()} minutes spent reading
          </div>
        </GlassCard>

        <GlassCard padding="20px">
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
            <span style={{ fontSize: "0.78rem", color: "#94A3B8", fontWeight: 600 }}>
              READING PACE
            </span>
            <Gauge size={18} color="#A0BDDB" />
          </div>
          <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>
            {sessionStats.avgPagesPerHour} <span style={{ fontSize: "1rem" }}>pgs/hr</span>
          </div>
          <div style={{ fontSize: "0.8rem", color: "#A0BDDB", marginTop: "4px" }}>
            Average reading velocity
          </div>
        </GlassCard>
      </div>

      {/* Filter & Search Bar */}
      <GlassCard padding="16px 20px" style={{ marginBottom: "24px" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "14px"
          }}
        >
          <div style={{ position: "relative", flex: "1 1 260px" }}>
            <Search
              size={17}
              color="#94A3B8"
              style={{
                position: "absolute",
                left: "14px",
                top: "50%",
                transform: "translateY(-50%)"
              }}
            />
            <input
              type="text"
              className="ui-input"
              placeholder="Search sessions by book title, notes, or date..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: "40px" }}
            />
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <select
              className="ui-select"
              style={{ width: "auto", minWidth: "180px" }}
              value={bookFilter}
              onChange={(e) => setBookFilter(e.target.value)}
            >
              <option value="all">All Books</option>
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>

            <select
              className="ui-select"
              style={{ width: "auto", minWidth: "170px" }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="pages">Sort: Most Pages Read</option>
              <option value="duration">Sort: Longest Duration</option>
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Sessions Feed */}
      {filteredSessions.length === 0 ? (
        <EmptyState
          icon={Clock}
          title={sessions.length === 0 ? "No Reading Sessions Recorded Yet" : "No Matching Sessions"}
          description={
            sessions.length === 0
              ? "Log your first reading session to start building your reading streak and tracking daily page velocity."
              : "Try adjusting your search or book filter."
          }
          actionLabel="Log Reading Session"
          onAction={handleOpenNew}
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {filteredSessions.map((session) => {
            const pace =
              session.durationMinutes > 0
                ? Math.round((session.pagesRead / session.durationMinutes) * 60)
                : 0;

            return (
              <GlassCard key={session.id} interactive padding="18px 22px">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "16px"
                  }}
                >
                  <div style={{ flex: "1 1 280px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <h3 style={{ fontSize: "1.02rem", fontWeight: 700, color: "#FFFFFF" }}>
                        {session.bookTitle || "Book Session"}
                      </h3>
                      <span
                        style={{
                          fontSize: "0.76rem",
                          color: "#A0BDDB",
                          background: "rgba(160, 189, 219, 0.12)",
                          border: "1px solid rgba(160, 189, 219, 0.28)",
                          padding: "3px 9px",
                          borderRadius: "99px",
                          fontWeight: 600,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px"
                        }}
                      >
                        <Calendar size={12} />
                        {formatReadableDate(session.dateStr)}
                      </span>
                    </div>

                    {session.notes && (
                      <p
                        style={{
                          fontSize: "0.85rem",
                          color: "#CBD5E1",
                          marginTop: "8px",
                          lineHeight: 1.5
                        }}
                      >
                        &ldquo;{session.notes}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Session Metrics & Actions */}
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <div
                      style={{
                        padding: "7px 12px",
                        borderRadius: "10px",
                        background: "rgba(160, 189, 219, 0.14)",
                        border: "1px solid rgba(160, 189, 219, 0.3)",
                        color: "#A0BDDB",
                        fontWeight: 700,
                        fontSize: "0.86rem"
                      }}
                    >
                      +{session.pagesRead} pages
                    </div>

                    <div
                      style={{
                        padding: "7px 12px",
                        borderRadius: "10px",
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(255, 255, 255, 0.09)",
                        color: "#CBD5E1",
                        fontWeight: 600,
                        fontSize: "0.84rem"
                      }}
                    >
                      {session.durationMinutes} mins ({pace} pgs/hr)
                    </div>

                    <button
                      onClick={() => handleOpenEdit(session)}
                      title="Edit Session"
                      style={{
                        padding: "8px 10px",
                        borderRadius: "9px",
                        background: "rgba(160, 189, 219, 0.1)",
                        border: "1px solid rgba(160, 189, 219, 0.25)",
                        color: "#A0BDDB",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center"
                      }}
                    >
                      <Edit3 size={15} />
                    </button>

                    <button
                      onClick={() => setDeletingSession(session)}
                      title="Delete Session"
                      style={{
                        padding: "8px 10px",
                        borderRadius: "9px",
                        background: "rgba(248, 113, 113, 0.1)",
                        border: "1px solid rgba(248, 113, 113, 0.25)",
                        color: "#F87171",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center"
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Session Modal */}
      <SessionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialSession={editingSession}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingSession)}
        onClose={() => setDeletingSession(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Reading Session"
        message={
          deletingSession
            ? `Are you sure you want to delete this ${deletingSession.pagesRead}-page session for "${deletingSession.bookTitle}"? The book's current page progress will be rolled back accordingly.`
            : ""
        }
        confirmLabel="Delete Session"
        loading={deleteLoading}
      />
    </div>
  );
}