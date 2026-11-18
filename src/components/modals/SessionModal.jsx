import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Clock, FileText, Sparkles } from "lucide-react";
import Modal from "../ui/Modal";
import InputField from "../ui/InputField";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useReading } from "../../context/ReadingContext";
import { useToast } from "../../context/ToastContext";
import {
  createReadingSession,
  updateReadingSession
} from "../../services/sessionService";
import { getTodayStr } from "../../utils/dateUtils";

export default function SessionModal({
  isOpen,
  onClose,
  initialSession = null,
  defaultDateStr = null,
  defaultBookId = null
}) {
  const { user } = useAuth();
  const { books, refreshReadingData } = useReading();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [bookId, setBookId] = useState("");
  const [dateStr, setDateStr] = useState(getTodayStr());
  const [pagesRead, setPagesRead] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Prioritize "currently_reading" books at the top of the selector
  const sortedBooks = useMemo(() => {
    const order = { currently_reading: 1, want_to_read: 2, on_hold: 3, completed: 4 };
    return [...books].sort((a, b) => (order[a.status] || 9) - (order[b.status] || 9));
  }, [books]);

  useEffect(() => {
    if (!isOpen) return;
    setError("");

    if (initialSession) {
      setBookId(initialSession.bookId || "");
      setDateStr(initialSession.dateStr || getTodayStr());
      setPagesRead(String(initialSession.pagesRead || ""));
      setDurationMinutes(String(initialSession.durationMinutes || "30"));
      setNotes(initialSession.notes || "");
    } else {
      const preferredBook =
        defaultBookId ||
        sortedBooks.find((b) => b.status === "currently_reading")?.id ||
        sortedBooks[0]?.id ||
        "";
      setBookId(preferredBook);
      setDateStr(defaultDateStr || getTodayStr());
      setPagesRead("");
      setDurationMinutes("30");
      setNotes("");
    }
  }, [isOpen, initialSession, defaultDateStr, defaultBookId, sortedBooks]);

  const selectedBook = useMemo(
    () => books.find((b) => b.id === bookId) || null,
    [books, bookId]
  );

  const remainingPages = useMemo(() => {
    if (!selectedBook) return 0;
    const total = Math.max(1, Number(selectedBook.totalPages) || 1);
    const oldSessionPages = initialSession && initialSession.bookId === selectedBook.id
      ? Number(initialSession.pagesRead) || 0
      : 0;
    const current = Math.max(0, (Number(selectedBook.currentPage) || 0) - oldSessionPages);
    return Math.max(0, total - current);
  }, [selectedBook, initialSession]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      if (initialSession) {
        await updateReadingSession(
          initialSession.id,
          initialSession,
          { bookId, dateStr, pagesRead, durationMinutes, notes },
          selectedBook
        );
        showToast({
          title: "Session Updated",
          message: `Updated your reading session for "${selectedBook?.title || "Book"}".`,
          type: "success"
        });
      } else {
        const result = await createReadingSession(
          user.uid,
          { bookId, dateStr, pagesRead, durationMinutes, notes },
          selectedBook
        );

        if (result.bookCompletedNow) {
          showToast({
            title: "Book Completed! 🎉",
            message: `Congratulations! You finished reading "${selectedBook.title}" (${result.totalPages} pages).`,
            type: "achievement",
            duration: 6000
          });
        } else {
          showToast({
            title: "Reading Session Logged",
            message: `+${pagesRead} pages recorded for "${selectedBook.title}". Streak & stats updated!`,
            type: "success"
          });
        }
      }

      await refreshReadingData();
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save reading session.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialSession ? "Edit Reading Session" : "Log Reading Session"}
      subtitle="Record your pages read and duration to update book progress, streaks, and analytics"
      maxWidth="540px"
    >
      {books.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "24px 12px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "14px"
          }}
        >
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "rgba(160, 189, 219, 0.12)",
              border: "1px solid rgba(160, 189, 219, 0.28)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <BookOpen size={24} color="#A0BDDB" />
          </div>
          <h4 style={{ fontSize: "1.05rem", color: "#FFFFFF" }}>No Books in Your Library Yet</h4>
          <p style={{ fontSize: "0.88rem", color: "#94A3B8", lineHeight: 1.5 }}>
            Please add a book to your personal library first before logging a reading session.
          </p>
          <Button
            variant="primary"
            onClick={() => {
              onClose();
              navigate("/library");
            }}
          >
            Go to My Library
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {error && (
            <div
              style={{
                padding: "11px 14px",
                borderRadius: "10px",
                background: "rgba(248, 113, 113, 0.12)",
                border: "1px solid rgba(248, 113, 113, 0.3)",
                color: "#FCA5A5",
                fontSize: "0.85rem"
              }}
            >
              {error}
            </div>
          )}

          {/* Book Selector */}
          <InputField
            label="Select Book"
            as="select"
            value={bookId}
            onChange={(e) => setBookId(e.target.value)}
            options={sortedBooks.map((b) => ({
              value: b.id,
              label: `${b.title} (${b.currentPage || 0}/${b.totalPages}p)`
            }))}
            required
          />

          {/* Selected Book Live Progress Helper */}
          {selectedBook && (
            <div
              style={{
                padding: "12px 14px",
                borderRadius: "12px",
                background: "rgba(160, 189, 219, 0.08)",
                border: "1px solid rgba(160, 189, 219, 0.22)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "10px"
              }}
            >
              <div style={{ fontSize: "0.82rem", color: "#CBD5E1" }}>
                Progress:{" "}
                <strong style={{ color: "#FFFFFF" }}>
                  {selectedBook.currentPage || 0} / {selectedBook.totalPages} pages
                </strong>{" "}
                ({remainingPages} remaining)
              </div>

              {remainingPages > 0 && (
                <button
                  type="button"
                  onClick={() => setPagesRead(String(remainingPages))}
                  style={{
                    background: "rgba(160, 189, 219, 0.16)",
                    border: "1px solid rgba(160, 189, 219, 0.35)",
                    color: "#A0BDDB",
                    borderRadius: "8px",
                    padding: "4px 10px",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px"
                  }}
                >
                  <Sparkles size={12} />
                  <span>Finish Book (+{remainingPages}p)</span>
                </button>
              )}
            </div>
          )}

          {/* Date, Pages Read & Duration */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
              gap: "12px"
            }}
          >
            <InputField
              label="Session Date"
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              required
            />
            <InputField
              label="Pages Read"
              type="number"
              min="1"
              max={remainingPages > 0 ? remainingPages : selectedBook?.totalPages}
              placeholder="e.g., 25"
              value={pagesRead}
              onChange={(e) => setPagesRead(e.target.value)}
              required
            />
            <InputField
              label="Duration (Minutes)"
              type="number"
              min="1"
              placeholder="e.g., 30"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              required
            />
          </div>

          {/* Quick Duration Presets */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.76rem", color: "#94A3B8", display: "flex", alignItems: "center", gap: "4px" }}>
              <Clock size={13} /> Quick duration:
            </span>
            {[15, 30, 45, 60, 90].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setDurationMinutes(String(mins))}
                style={{
                  padding: "4px 10px",
                  borderRadius: "8px",
                  border:
                    Number(durationMinutes) === mins
                      ? "1px solid #A0BDDB"
                      : "1px solid rgba(255, 255, 255, 0.08)",
                  background:
                    Number(durationMinutes) === mins
                      ? "rgba(160, 189, 219, 0.2)"
                      : "rgba(8, 8, 19, 0.6)",
                  color: Number(durationMinutes) === mins ? "#A0BDDB" : "#94A3B8",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                {mins}m
              </button>
            ))}
          </div>

          {/* Optional Session Notes */}
          <InputField
            label="Session Notes (Optional)"
            as="textarea"
            rows={3}
            placeholder="Key insights, favorite quotes, or summary of what you read today..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "10px",
              paddingTop: "12px",
              borderTop: "1px solid rgba(255, 255, 255, 0.08)"
            }}
          >
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" icon={FileText} disabled={saving}>
              {saving ? "Saving..." : initialSession ? "Update Session" : "Log Session"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}