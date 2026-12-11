import { useState } from "react";
import { Star } from "lucide-react";
import Modal from "../ui/Modal";
import InputField from "../ui/InputField";
import Button from "../ui/Button";
import { BOOK_STATUSES, BOOK_GENRES } from "../../services/bookService";
import { getTodayStr } from "../../utils/dateUtils";

function getInitialForm(book) {
  return {
    title: book?.title || "",
    author: book?.author || "",
    coverUrl: book?.coverUrl || "",
    genre: book?.genre || "Other",
    publicationYear: book?.publicationYear || "",
    totalPages: String(book?.totalPages || ""),
    currentPage: String(book?.currentPage || 0),
    status: book?.status || "currently_reading",
    startDate: book?.startDate || "",
    completionDate: book?.completionDate || "",
    rating: Number(book?.rating) || 0,
    notes: book?.notes || ""
  };
}

function BookForm({ onClose, onSave, initialBook }) {
  const [form, setForm] = useState(() => getInitialForm(initialBook));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // A new book only needs the choices that make sense for it.
  const statuses = initialBook
    ? BOOK_STATUSES
    : BOOK_STATUSES.filter((s) => s.value !== "on_hold");

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const field = (name) => ({
    value: form[name],
    onChange: (e) => set(name, e.target.value)
  });

  const handleStatus = (status) => {
    setForm((prev) => {
      const next = { ...prev, status };
      if (status === "completed") {
        next.completionDate = prev.completionDate || getTodayStr();
      } else {
        next.completionDate = "";
        // A finished book sits on its last page, which would mark it finished
        // again on save, so re-opening it starts from the beginning.
        if (initialBook?.status === "completed" && prev.status === "completed") {
          next.currentPage = "0";
        }
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      {error && <div className="form-error" role="alert">{error}</div>}

      <InputField label="Book name" placeholder="Atomic Habits" autoFocus={!initialBook} required {...field("title")} />
      <InputField label="Author" placeholder="James Clear" required {...field("author")} />
      <InputField label="How many pages does it have?" type="number" min="1" max="50000" placeholder="320" required {...field("totalPages")} />

      <fieldset className="form-group">
        <legend>Are you reading it now?</legend>
        <div className="chips">
          {statuses.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={form.status === s.value}
              className={`chip${form.status === s.value ? " is-active" : ""}`}
              onClick={() => handleStatus(s.value)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </fieldset>

      {(form.status === "currently_reading" || form.status === "on_hold") && (
        <InputField
          label="What page are you on?"
          type="number"
          min="0"
          max={form.totalPages || undefined}
          {...field("currentPage")}
        />
      )}

      <details className="more">
        <summary>More details (optional)</summary>
        <div className="more-body">
          <div className="form-grid">
            <InputField label="Type of book" as="select" options={BOOK_GENRES.map((g) => ({ value: g, label: g }))} {...field("genre")} />
            <InputField label="Year published" type="number" {...field("publicationYear")} />
            <InputField label="Started on" type="date" {...field("startDate")} />
            {form.status === "completed" && (
              <InputField label="Finished on" type="date" {...field("completionDate")} />
            )}
          </div>
          <InputField label="Cover picture link" placeholder="https://..." {...field("coverUrl")} />
          <div>
            <div className="field-label">Your rating</div>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className="star-btn"
                aria-label={`${n} of 5 stars`}
                aria-pressed={form.rating === n}
                onClick={() => set("rating", form.rating === n ? 0 : n)}
              >
                <Star size={24} fill={n <= form.rating ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          <InputField label="Notes" as="textarea" rows={3} {...field("notes")} />
        </div>
      </details>

      <Button type="submit" size="lg" fullWidth disabled={saving}>
        {saving ? "Saving..." : initialBook ? "Save" : "Add book"}
      </Button>
    </form>
  );
}

export default function BookModal({ isOpen, onClose, onSave, initialBook = null }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialBook ? "Edit book" : "Add a book"} maxWidth="480px">
      <BookForm onClose={onClose} onSave={onSave} initialBook={initialBook} />
    </Modal>
  );
}
