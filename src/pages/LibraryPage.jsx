import { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import {
  BookOpen,
  Plus,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List as ListIcon,
  Star,
  Edit3,
  Trash2,
  CheckCircle2,
  Clock,
  Bookmark,
  PauseCircle
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useReading } from "../context/ReadingContext";
import { useToast } from "../context/ToastContext";
import {
  BOOK_STATUSES,
  BOOK_GENRES,
  createBookInFirestore,
  updateBookInFirestore,
  deleteBookFromFirestore
} from "../services/bookService";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Skeleton from "../components/ui/Skeleton";
import BookModal from "../components/modals/BookModal";

const STATUS_META = {
  currently_reading: {
    label: "Reading now",
    color: "#A0BDDB",
    bg: "rgba(160, 189, 219, 0.14)",
    border: "rgba(160, 189, 219, 0.35)",
    icon: Clock
  },
  want_to_read: {
    label: "Want to read",
    color: "#CBD5E1",
    bg: "rgba(255, 255, 255, 0.06)",
    border: "rgba(255, 255, 255, 0.14)",
    icon: Bookmark
  },
  completed: {
    label: "Finished",
    color: "#34D399",
    bg: "rgba(52, 211, 153, 0.12)",
    border: "rgba(52, 211, 153, 0.3)",
    icon: CheckCircle2
  },
  on_hold: {
    label: "Paused",
    color: "#FBBF24",
    bg: "rgba(251, 191, 36, 0.12)",
    border: "rgba(251, 191, 36, 0.3)",
    icon: PauseCircle
  }
};

export default function LibraryPage() {
  const { user } = useAuth();
  const { books, loadingData, refreshReadingData } = useReading();
  const { showToast } = useToast();
  const { openReading } = useOutletContext();
  const [showFilters, setShowFilters] = useState(false);

  // Filters & Layout State
  const [statusFilter, setStatusFilter] = useState("all");
  const [genreFilter, setGenreFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recent"); // recent | title | progress | rating | pages
  const [viewMode, setViewMode] = useState("grid"); // grid | list

  // Modal & Confirmation State
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [deletingBook, setDeletingBook] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Status Counts
  const statusCounts = useMemo(() => {
    const counts = {
      all: books.length,
      currently_reading: 0,
      want_to_read: 0,
      completed: 0,
      on_hold: 0
    };
    books.forEach((b) => {
      if (counts[b.status] !== undefined) counts[b.status] += 1;
    });
    return counts;
  }, [books]);

  // Filtered and Sorted Books
  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return books
      .filter((book) => {
        if (statusFilter !== "all" && book.status !== statusFilter) return false;
        if (genreFilter !== "all" && book.genre !== genreFilter) return false;
        if (q) {
          const matchTitle = (book.title || "").toLowerCase().includes(q);
          const matchAuthor = (book.author || "").toLowerCase().includes(q);
          const matchGenre = (book.genre || "").toLowerCase().includes(q);
          const matchNotes = (book.notes || "").toLowerCase().includes(q);
          if (!matchTitle && !matchAuthor && !matchGenre && !matchNotes) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "title") {
          return (a.title || "").localeCompare(b.title || "");
        }
        if (sortBy === "rating") {
          return (Number(b.rating) || 0) - (Number(a.rating) || 0);
        }
        if (sortBy === "pages") {
          return (Number(b.totalPages) || 0) - (Number(a.totalPages) || 0);
        }
        if (sortBy === "progress") {
          const pctA = (Number(a.currentPage) || 0) / Math.max(1, Number(a.totalPages) || 1);
          const pctB = (Number(b.currentPage) || 0) / Math.max(1, Number(b.totalPages) || 1);
          return pctB - pctA;
        }
        return (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0);
      });
  }, [books, statusFilter, genreFilter, searchQuery, sortBy]);

  const handleOpenAdd = () => {
    setEditingBook(null);
    setBookModalOpen(true);
  };

  const handleOpenEdit = (book) => {
    setEditingBook(book);
    setBookModalOpen(true);
  };

  const handleSaveBook = async (formData) => {
    if (editingBook) {
      await updateBookInFirestore(editingBook.id, formData);
      showToast({
        title: "Book saved",
        message: `"${formData.title}" was saved.`,
        type: "success"
      });
    } else {
      await createBookInFirestore(user.uid, formData);
      showToast({
        title: "Book Added",
        message: `"${formData.title}" is now in My Books.`,
        type: "success"
      });
    }
    await refreshReadingData();
  };

  const handleConfirmDelete = async () => {
    if (!deletingBook) return;
    setDeleteLoading(true);
    try {
      await deleteBookFromFirestore(deletingBook.id);
      showToast({
        title: "Book Removed",
        message: `"${deletingBook.title}" was deleted from your library.`,
        type: "info"
      });
      setDeletingBook(null);
      await refreshReadingData();
    } catch (error) {
      showToast({
        title: "Delete Failed",
        message: error.message || "Could not delete the book.",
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
          <Skeleton height="44px" width="160px" />
        </div>
        <Skeleton height="72px" style={{ marginBottom: "24px" }} />
        <div className="kpi-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} height="280px" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">My Books</h1>
          <p className="page-subtitle">
            All your books in one place
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={handleOpenAdd}>
          Add a book
        </Button>
      </div>

      {/* Status Filter Pills */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          flexWrap: "wrap",
          marginBottom: "20px"
        }}
      >
        {[
          { key: "all", label: "All" },
          ...BOOK_STATUSES.map((s) => ({ key: s.value, label: s.label }))
        ]
          .filter((tab) => tab.key === "all" || tab.key === statusFilter || statusCounts[tab.key] > 0)
          .map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              style={{
                padding: "9px 15px",
                borderRadius: "12px",
                border: active
                  ? "1px solid #A0BDDB"
                  : "1px solid rgba(255, 255, 255, 0.08)",
                background: active
                  ? "#A0BDDB"
                  : "rgba(20, 20, 20, 0.65)",
                color: active ? "#080813" : "#CBD5E1",
                fontWeight: active ? 700 : 500,
                fontSize: "0.86rem",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.16s ease"
              }}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  padding: "2px 7px",
                  borderRadius: "99px",
                  fontSize: "0.74rem",
                  background: active
                    ? "rgba(8, 8, 19, 0.2)"
                    : "rgba(255, 255, 255, 0.07)",
                  color: active ? "#080813" : "#A0BDDB",
                  fontWeight: 700
                }}
              >
                {statusCounts[tab.key] || 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search, Genre Filter, Sort & Layout Switcher */}
      {books.length > 5 && <GlassCard padding="16px 20px" style={{ marginBottom: "24px" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "14px"
          }}
        >
          {/* Search Input */}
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
              placeholder="Find a book"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: "40px" }}
            />
          </div>

          <Button
            variant="ghost"
            size="sm"
            icon={SlidersHorizontal}
            onClick={() => setShowFilters((v) => !v)}
          >
            {showFilters ? "Hide filters" : "Filters"}
          </Button>

          {/* Controls */}
          {showFilters && <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <select
              className="ui-select"
              style={{ width: "auto", minWidth: "155px" }}
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
            >
              <option value="all">All types</option>
              {BOOK_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              className="ui-select"
              style={{ width: "auto", minWidth: "165px" }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="recent">Newest first</option>
              <option value="title">Name (A–Z)</option>
              <option value="progress">Most read</option>
              <option value="rating">Best rated</option>
              <option value="pages">Longest</option>
            </select>

            {/* Grid / List Toggle */}
            <div
              style={{
                display: "flex",
                background: "rgba(8, 8, 19, 0.75)",
                padding: "4px",
                borderRadius: "11px",
                border: "1px solid rgba(255, 255, 255, 0.08)"
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="Grid View"
                style={{
                  padding: "7px 10px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  background: viewMode === "grid" ? "#A0BDDB" : "transparent",
                  color: viewMode === "grid" ? "#080813" : "#94A3B8",
                  display: "flex",
                  alignItems: "center"
                }}
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                title="List View"
                style={{
                  padding: "7px 10px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  background: viewMode === "list" ? "#A0BDDB" : "transparent",
                  color: viewMode === "list" ? "#080813" : "#94A3B8",
                  display: "flex",
                  alignItems: "center"
                }}
              >
                <ListIcon size={16} />
              </button>
            </div>
          </div>}
        </div>
      </GlassCard>}

      {/* Books Display */}
      {filteredBooks.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={books.length === 0 ? "No books yet" : "No books found"}
          description={
            books.length === 0
              ? "Add the book you are reading now to get started."
              : "Try another word or show all books."
          }
          actionLabel={books.length === 0 ? "Add my first book" : "Show all books"}
          onAction={() => {
            if (books.length === 0) {
              handleOpenAdd();
            } else {
              setStatusFilter("all");
              setGenreFilter("all");
              setSearchQuery("");
            }
          }}
        />
      ) : viewMode === "grid" ? (
        /* GRID LAYOUT */
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 310px), 1fr))",
            gap: "20px"
          }}
        >
          {filteredBooks.map((book) => {
            const total = Math.max(1, Number(book.totalPages) || 1);
            const curr = Math.min(total, Number(book.currentPage) || 0);
            const pct = Math.round((curr / total) * 100);
            const meta = STATUS_META[book.status] || STATUS_META.want_to_read;
            const StatusIcon = meta.icon;

            return (
              <GlassCard
                key={book.id}
                interactive
                padding="20px"
                style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "16px" }}
              >
                <div style={{ display: "flex", gap: "16px" }}>
                  {/* Book Cover */}
                  <div
                    style={{
                      width: "84px",
                      height: "124px",
                      borderRadius: "12px",
                      background:
                        "linear-gradient(150deg, rgba(160, 189, 219, 0.22) 0%, rgba(8, 8, 19, 0.92) 100%)",
                      border: "1px solid rgba(160, 189, 219, 0.28)",
                      overflow: "hidden",
                      flexShrink: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "8px",
                      textAlign: "center",
                      boxShadow: "0 8px 20px rgba(0, 0, 0, 0.45)"
                    }}
                  >
                    {book.coverUrl ? (
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          borderRadius: "8px"
                        }}
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <>
                        <BookOpen size={20} color="#A0BDDB" />
                        <span
                          style={{
                            fontSize: "0.68rem",
                            fontWeight: 600,
                            color: "#FFFFFF",
                            marginTop: "6px",
                            lineHeight: 1.2,
                            display: "-webkit-box",
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden"
                          }}
                        >
                          {book.title}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Book Meta */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: "4px 9px",
                        borderRadius: "99px",
                        background: meta.bg,
                        border: `1px solid ${meta.border}`,
                        color: meta.color,
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        marginBottom: "8px"
                      }}
                    >
                      <StatusIcon size={12} />
                      <span>{meta.label}</span>
                    </div>

                    <h3
                      style={{
                        fontSize: "1.05rem",
                        fontWeight: 700,
                        color: "#FFFFFF",
                        lineHeight: 1.3,
                        marginBottom: "4px",
                        wordBreak: "break-word"
                      }}
                    >
                      {book.title}
                    </h3>
                    <div style={{ fontSize: "0.84rem", color: "#94A3B8", marginBottom: "8px" }}>
                      {book.author}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <span
                        style={{
                          fontSize: "0.73rem",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          background: "rgba(255, 255, 255, 0.05)",
                          color: "#CBD5E1"
                        }}
                      >
                        {book.genre || "General"}
                      </span>

                      {Number(book.rating) > 0 && (
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "3px",
                            color: "#A0BDDB",
                            fontSize: "0.78rem",
                            fontWeight: 700
                          }}
                        >
                          <Star size={13} fill="#A0BDDB" color="#A0BDDB" />
                          <span>{book.rating}.0</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress Bar & Notes Preview */}
                <div>
                  {book.notes && (
                    <p
                      style={{
                        fontSize: "0.8rem",
                        color: "#94A3B8",
                        fontStyle: "italic",
                        marginBottom: "12px",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden"
                      }}
                    >
                      &ldquo;{book.notes}&rdquo;
                    </p>
                  )}

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.8rem",
                      marginBottom: "6px"
                    }}
                  >
                    <span style={{ color: "#94A3B8" }}>
                      {curr} / {total} pages
                    </span>
                    <span style={{ color: "#A0BDDB", fontWeight: 700 }}>{pct}%</span>
                  </div>

                  <div
                    style={{
                      width: "100%",
                      height: "7px",
                      borderRadius: "99px",
                      background: "rgba(255, 255, 255, 0.08)",
                      overflow: "hidden",
                      marginBottom: "14px"
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background:
                          book.status === "completed"
                            ? "#34D399"
                            : "linear-gradient(90deg, #A0BDDB, #d4e5f7)",
                        transition: "width 0.35s ease"
                      }}
                    />
                  </div>

                  {/* Card Actions */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingTop: "10px",
                      borderTop: "1px solid rgba(255, 255, 255, 0.06)"
                    }}
                  >
                    {book.status === "completed" ? (
                      <span className="muted">Finished 🎉</span>
                    ) : (
                      <Button size="sm" icon={Plus} onClick={() => openReading(book.id)}>
                        {book.status === "want_to_read" ? "Start reading" : "Add reading"}
                      </Button>
                    )}
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        onClick={() => handleOpenEdit(book)}
                        title="Edit Book"
                        style={{
                          padding: "7px 10px",
                          borderRadius: "9px",
                          background: "rgba(160, 189, 219, 0.1)",
                          border: "1px solid rgba(160, 189, 219, 0.25)",
                          color: "#A0BDDB",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "5px",
                          fontSize: "0.78rem",
                          fontWeight: 600
                        }}
                      >
                        <Edit3 size={14} />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => setDeletingBook(book)}
                        title="Delete Book"
                        style={{
                          padding: "7px 9px",
                          borderRadius: "9px",
                          background: "rgba(248, 113, 113, 0.1)",
                          border: "1px solid rgba(248, 113, 113, 0.25)",
                          color: "#F87171",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center"
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        /* LIST LAYOUT */
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {filteredBooks.map((book) => {
            const total = Math.max(1, Number(book.totalPages) || 1);
            const curr = Math.min(total, Number(book.currentPage) || 0);
            const pct = Math.round((curr / total) * 100);
            const meta = STATUS_META[book.status] || STATUS_META.want_to_read;

            return (
              <GlassCard key={book.id} interactive padding="16px 20px">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "18px",
                    flexWrap: "wrap"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "14px", flex: "1 1 260px" }}>
                    <div
                      style={{
                        width: "46px",
                        height: "64px",
                        borderRadius: "8px",
                        background: "rgba(160, 189, 219, 0.14)",
                        border: "1px solid rgba(160, 189, 219, 0.28)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        flexShrink: 0
                      }}
                    >
                      {book.coverUrl ? (
                        <img
                          src={book.coverUrl}
                          alt={book.title}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <BookOpen size={18} color="#A0BDDB" />
                      )}
                    </div>
                    <div>
                      <h4 style={{ fontSize: "1rem", fontWeight: 700, color: "#FFFFFF" }}>
                        {book.title}
                      </h4>
                      <div style={{ fontSize: "0.82rem", color: "#94A3B8" }}>
                        {book.author} • {book.genre}
                      </div>
                    </div>
                  </div>

                  <div style={{ flex: "1 1 180px", maxWidth: "240px" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.78rem",
                        marginBottom: "5px"
                      }}
                    >
                      <span style={{ color: "#94A3B8" }}>
                        {curr} / {total} p
                      </span>
                      <span style={{ color: "#A0BDDB", fontWeight: 700 }}>{pct}%</span>
                    </div>
                    <div
                      style={{
                        width: "100%",
                        height: "6px",
                        borderRadius: "99px",
                        background: "rgba(255, 255, 255, 0.08)",
                        overflow: "hidden"
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          background: book.status === "completed" ? "#34D399" : "#A0BDDB"
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span
                      style={{
                        padding: "5px 10px",
                        borderRadius: "99px",
                        background: meta.bg,
                        border: `1px solid ${meta.border}`,
                        color: meta.color,
                        fontSize: "0.75rem",
                        fontWeight: 600
                      }}
                    >
                      {meta.label}
                    </span>

                    <button
                      onClick={() => handleOpenEdit(book)}
                      style={{
                        padding: "7px 10px",
                        borderRadius: "9px",
                        background: "rgba(160, 189, 219, 0.1)",
                        border: "1px solid rgba(160, 189, 219, 0.25)",
                        color: "#A0BDDB",
                        cursor: "pointer"
                      }}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      onClick={() => setDeletingBook(book)}
                      style={{
                        padding: "7px 10px",
                        borderRadius: "9px",
                        background: "rgba(248, 113, 113, 0.1)",
                        border: "1px solid rgba(248, 113, 113, 0.25)",
                        color: "#F87171",
                        cursor: "pointer"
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

      {/* Add / Edit Book Modal */}
      <BookModal
        isOpen={bookModalOpen}
        onClose={() => setBookModalOpen(false)}
        onSave={handleSaveBook}
        initialBook={editingBook}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingBook)}
        onClose={() => setDeletingBook(null)}
        onConfirm={handleConfirmDelete}
        title="Delete this book?"
        message={
          deletingBook
            ? `"${deletingBook.title}" will be deleted forever. Your reading history will stay.`
            : ""
        }
        confirmLabel="Delete Book"
        loading={deleteLoading}
      />
    </div>
  );
}