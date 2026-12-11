import { useState } from "react";
import Modal from "../ui/Modal";
import InputField from "../ui/InputField";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useReading } from "../../context/ReadingContext";
import { useToast } from "../../context/ToastContext";
import { createReadingSession, updateReadingSession } from "../../services/sessionService";
import { getAppliedPages } from "../../utils/sessionProgress";
import { getTodayStr } from "../../utils/dateUtils";

const STATUS_ORDER = { currently_reading: 1, want_to_read: 2, on_hold: 3, completed: 4 };
const QUICK_PAGES = [5, 10, 20, 30];
const QUICK_MINUTES = [15, 30, 45, 60];

function SessionForm({ onClose, initialSession, defaultDateStr, defaultBookId }) {
  const { user } = useAuth();
  const { books, refreshReadingData } = useReading();
  const { showToast } = useToast();

  const sortedBooks = [...books].sort(
    (a, b) => (STATUS_ORDER[a.status] || 9) - (STATUS_ORDER[b.status] || 9)
  );

  const [bookId, setBookId] = useState(
    initialSession
      ? initialSession.bookId || ""
      : defaultBookId || sortedBooks[0]?.id || ""
  );
  const [pageNow, setPageNow] = useState("");
  const [pagesRead, setPagesRead] = useState(String(initialSession?.pagesRead || ""));
  const [minutes, setMinutes] = useState(String(initialSession?.durationMinutes || "30"));
  const [dateStr, setDateStr] = useState(
    initialSession?.dateStr || defaultDateStr || getTodayStr()
  );
  const [notes, setNotes] = useState(initialSession?.notes || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const book = books.find((b) => b.id === bookId) || null;
  const total = Math.max(1, Number(book?.totalPages) || 1);
  const current = Math.min(total, Number(book?.currentPage) || 0);

  // Asking "what page are you on?" is easiest, but when editing an old entry or
  // re-reading a finished book only a page count makes sense.
  const askPageNow = Boolean(book) && !initialSession && current < total;
  const pagesFromPageNow = (parseInt(pageNow, 10) || 0) - current;

  const ownPages =
    initialSession && initialSession.bookId === bookId ? getAppliedPages(initialSession) : 0;
  const remaining = total - Math.max(0, current - ownPages);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (askPageNow && pagesFromPageNow <= 0) {
      setError(`You were already on page ${current}. Please enter a bigger number.`);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        bookId,
        dateStr,
        pagesRead: askPageNow ? pagesFromPageNow : pagesRead,
        durationMinutes: minutes,
        notes
      };

      if (initialSession) {
        const oldBook = books.find((b) => b.id === initialSession.bookId) || null;
        await updateReadingSession(initialSession.id, initialSession, payload, book, oldBook);
        showToast({ title: "Saved", message: "Your reading was updated." });
      } else {
        const result = await createReadingSession(user.uid, payload, book);
        if (result.bookCompletedNow) {
          showToast({
            title: "You finished the book! 🎉",
            message: `Congratulations on reading "${book.title}".`,
            type: "achievement",
            duration: 6000
          });
        } else {
          showToast({
            title: "Saved. Well done!",
            message: `+${payload.pagesRead} pages in "${book.title}".`
          });
        }
      }

      onClose();
      await refreshReadingData();
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      {error && <div className="form-error" role="alert">{error}</div>}

      <InputField
        label="Book"
        as="select"
        value={bookId}
        onChange={(e) => {
          setBookId(e.target.value);
          setPageNow("");
        }}
        options={[
          ...(book ? [] : [{ value: bookId, label: "Choose a book" }]),
          ...sortedBooks.map((b) => ({ value: b.id, label: b.title }))
        ]}
      />

      {askPageNow ? (
        <div className="form-group">
          <InputField
            label="What page are you on now?"
            type="number"
            min={current + 1}
            max={total}
            placeholder={String(Math.min(total, current + 10))}
            value={pageNow}
            onChange={(e) => setPageNow(e.target.value)}
            className="is-big"
            autoFocus
            required
          />
          <div className="form-hint" aria-live="polite">
            {pagesFromPageNow > 0
              ? `You read ${pagesFromPageNow} ${pagesFromPageNow === 1 ? "page" : "pages"} 👏`
              : current > 0
                ? `Last time you stopped on page ${current} of ${total}.`
                : `This book has ${total} pages.`}
          </div>
          <div className="chips">
            {QUICK_PAGES.filter((n) => current + n < total).map((n) => (
              <button
                key={n}
                type="button"
                className={`chip${pagesFromPageNow === n ? " is-active" : ""}`}
                onClick={() => setPageNow(String(current + n))}
              >
                +{n} pages
              </button>
            ))}
            <button
              type="button"
              className={`chip${Number(pageNow) === total ? " is-active" : ""}`}
              onClick={() => setPageNow(String(total))}
            >
              I finished it!
            </button>
          </div>
        </div>
      ) : (
        <InputField
          label="How many pages did you read?"
          type="number"
          min="1"
          max={remaining > 0 ? remaining : total}
          value={pagesRead}
          onChange={(e) => setPagesRead(e.target.value)}
          className="is-big"
          required
        />
      )}

      <div className="form-group">
        <InputField
          label="How many minutes did you read?"
          type="number"
          min="1"
          max="1440"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          required
        />
        <div className="chips">
          {QUICK_MINUTES.map((n) => (
            <button
              key={n}
              type="button"
              className={`chip${Number(minutes) === n ? " is-active" : ""}`}
              onClick={() => setMinutes(String(n))}
            >
              {n} min
            </button>
          ))}
        </div>
      </div>

      <details className="more" open={Boolean(initialSession || defaultDateStr)}>
        <summary>Change date or add a note</summary>
        <div className="more-body">
          <InputField
            label="Date"
            type="date"
            max={getTodayStr()}
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            required
          />
          <InputField
            label="Note"
            as="textarea"
            rows={3}
            placeholder="Anything you want to remember"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </details>

      <Button type="submit" size="lg" fullWidth disabled={saving}>
        {saving ? "Saving..." : "Save"}
      </Button>
    </form>
  );
}

export default function SessionModal({
  isOpen,
  onClose,
  initialSession = null,
  defaultDateStr = null,
  defaultBookId = null,
  onAddBook = null
}) {
  const { books, loadingData } = useReading();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialSession ? "Edit reading" : "Add reading"}
      maxWidth="480px"
    >
      {loadingData ? (
        <p className="muted">Loading your books...</p>
      ) : books.length === 0 ? (
        <div className="form">
          <p className="muted">First, add the book you are reading.</p>
          {onAddBook && <Button size="lg" fullWidth onClick={onAddBook}>Add a book</Button>}
        </div>
      ) : (
        <SessionForm
          onClose={onClose}
          initialSession={initialSession}
          defaultDateStr={defaultDateStr}
          defaultBookId={defaultBookId}
        />
      )}
    </Modal>
  );
}
