import { useState, useMemo } from "react";
import {
  Clock,
  Plus,
  Search,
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
        title: "Deleted",
        message: "Your book progress was updated too.",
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

  if (loadingData) {
    return (
      <div>
        <div className="page-header">
          <Skeleton height="56px" width="280px" />
          <Skeleton height="44px" width="180px" />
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
          <h1 className="page-title">History</h1>
          <p className="page-subtitle">
            Everything you have read
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={handleOpenNew}>
          Add reading
        </Button>
      </div>

      {/* Filter & Search Bar */}
      {sessions.length > 5 && <GlassCard padding="16px 20px" style={{ marginBottom: "24px" }}>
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
              placeholder="Find by book or note"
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
              <option value="all">All books</option>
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
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="pages">Most pages</option>
              <option value="duration">Longest time</option>
            </select>
          </div>
        </div>
      </GlassCard>}

      {/* Sessions Feed */}
      {filteredSessions.length === 0 ? (
        <EmptyState
          icon={Clock}
          title={sessions.length === 0 ? "Nothing here yet" : "Nothing found"}
          description={
            sessions.length === 0
              ? "After you read, press Add reading and it will show up here."
              : "Try another word or book."
          }
          actionLabel="Add reading"
          onAction={handleOpenNew}
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {filteredSessions.map((session) => {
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
                      {session.durationMinutes} min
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
                      title="Delete"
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
        title="Delete this reading?"
        message={
          deletingSession
            ? `Your reading of ${deletingSession.pagesRead} pages of "${deletingSession.bookTitle}" will be deleted, and your place in the book will be updated.`
            : ""
        }
        confirmLabel="Delete"
        loading={deleteLoading}
      />
    </div>
  );
}