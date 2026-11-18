import { useState, useEffect } from "react";
import { Star, BookOpen } from "lucide-react";
import Modal from "../ui/Modal";
import InputField from "../ui/InputField";
import Button from "../ui/Button";
import { BOOK_STATUSES, BOOK_GENRES } from "../../services/bookService";
import { getTodayStr } from "../../utils/dateUtils";

const INITIAL_FORM = {
  title: "",
  author: "",
  coverUrl: "",
  genre: "Fiction",
  publicationYear: "",
  totalPages: "",
  currentPage: "0",
  status: "currently_reading",
  startDate: getTodayStr(),
  completionDate: "",
  rating: 0,
  notes: ""
};

export default function BookModal({ isOpen, onClose, onSave, initialBook = null }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialBook) {
      setForm({
        title: initialBook.title || "",
        author: initialBook.author || "",
        coverUrl: initialBook.coverUrl || "",
        genre: initialBook.genre || "Fiction",
        publicationYear: initialBook.publicationYear || "",
        totalPages: String(initialBook.totalPages || ""),
        currentPage: String(initialBook.currentPage || 0),
        status: initialBook.status || "currently_reading",
        startDate: initialBook.startDate || "",
        completionDate: initialBook.completionDate || "",
        rating: Number(initialBook.rating) || 0,
        notes: initialBook.notes || ""
      });
    } else {
      setForm({ ...INITIAL_FORM, startDate: getTodayStr() });
    }
    setError("");
  }, [initialBook, isOpen]);

  const handleChange = (field, value) => {
    setForm((prev) => {
      const updated = { ...prev, [field]: value };

      if (field === "status") {
        if (value === "completed" && prev.totalPages) {
          updated.currentPage = String(prev.totalPages);
          if (!prev.completionDate) updated.completionDate = getTodayStr();
        } else if (value === "want_to_read") {
          updated.currentPage = "0";
        } else if (value === "currently_reading" && !prev.startDate) {
          updated.startDate = getTodayStr();
        }
      }

      return updated;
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
      setError(err.message || "Failed to save book.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialBook ? "Edit Book Details" : "Add Book to Library"}
      subtitle={
        initialBook
          ? "Update reading progress, status, or personal notes"
          : "Add a new book to your personal collection"
      }
      maxWidth="640px"
    >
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

        {/* Top Row: Cover Preview + Title & Author */}
        <div style={{ display: "flex", gap: "18px", alignItems: "flex-start", flexWrap: "wrap" }}>
          <div
            style={{
              width: "92px",
              height: "134px",
              borderRadius: "12px",
              background: "linear-gradient(145deg, rgba(160, 189, 219, 0.18), rgba(8, 8, 19, 0.9))",
              border: "1px solid rgba(160, 189, 219, 0.3)",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              textAlign: "center",
              padding: "8px"
            }}
          >
            {form.coverUrl ? (
              <img
                src={form.coverUrl}
                alt="Cover preview"
                style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "8px" }}
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <>
                <BookOpen size={22} color="#A0BDDB" />
                <span
                  style={{
                    fontSize: "0.68rem",
                    color: "#94A3B8",
                    marginTop: "6px",
                    lineHeight: 1.2
                  }}
                >
                  {form.title ? form.title.slice(0, 22) : "Book Cover"}
                </span>
              </>
            )}
          </div>

          <div style={{ flex: 1, minWidth: "240px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <InputField
              label="Book Title"
              placeholder="e.g., Atomic Habits"
              value={form.title}
              onChange={(e) => handleChange("title", e.target.value)}
              required
            />
            <InputField
              label="Author"
              placeholder="e.g., James Clear"
              value={form.author}
              onChange={(e) => handleChange("author", e.target.value)}
              required
            />
          </div>
        </div>

        {/* Genre, Status, Publication Year */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "12px"
          }}
        >
          <InputField
            label="Reading Status"
            as="select"
            value={form.status}
            onChange={(e) => handleChange("status", e.target.value)}
            options={BOOK_STATUSES}
          />
          <InputField
            label="Category / Genre"
            as="select"
            value={form.genre}
            onChange={(e) => handleChange("genre", e.target.value)}
            options={BOOK_GENRES.map((g) => ({ value: g, label: g }))}
          />
          <InputField
            label="Publication Year (Optional)"
            type="number"
            placeholder="e.g., 2018"
            value={form.publicationYear}
            onChange={(e) => handleChange("publicationYear", e.target.value)}
          />
        </div>

        {/* Pages & Cover Image URL */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "12px"
          }}
        >
          <InputField
            label="Total Pages"
            type="number"
            min="1"
            placeholder="e.g., 320"
            value={form.totalPages}
            onChange={(e) => handleChange("totalPages", e.target.value)}
            required
          />
          <InputField
            label="Current Page"
            type="number"
            min="0"
            max={form.totalPages || undefined}
            placeholder="0"
            value={form.currentPage}
            onChange={(e) => handleChange("currentPage", e.target.value)}
          />
          <InputField
            label="Cover Image URL (Optional)"
            placeholder="https://..."
            value={form.coverUrl}
            onChange={(e) => handleChange("coverUrl", e.target.value)}
          />
        </div>

        {/* Dates */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "12px"
          }}
        >
          <InputField
            label="Start Date"
            type="date"
            value={form.startDate}
            onChange={(e) => handleChange("startDate", e.target.value)}
          />
          <InputField
            label="Completion Date"
            type="date"
            value={form.completionDate}
            onChange={(e) => handleChange("completionDate", e.target.value)}
          />
        </div>

        {/* Rating Selector */}
        <div>
          <label
            style={{
              display: "block",
              fontSize: "0.82rem",
              fontWeight: 500,
              color: "#CBD5E1",
              marginBottom: "6px"
            }}
          >
            Personal Rating ({form.rating} / 5)
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {[1, 2, 3, 4, 5].map((starValue) => {
              const active = starValue <= form.rating;
              return (
                <button
                  key={starValue}
                  type="button"
                  onClick={() =>
                    handleChange("rating", form.rating === starValue ? 0 : starValue)
                  }
                  style={{
                    background: "rgba(8, 8, 19, 0.7)",
                    border: active
                      ? "1px solid rgba(160, 189, 219, 0.5)"
                      : "1px solid rgba(255, 255, 255, 0.08)",
                    borderRadius: "10px",
                    padding: "8px 10px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    color: active ? "#A0BDDB" : "#64748B"
                  }}
                >
                  <Star
                    size={16}
                    fill={active ? "#A0BDDB" : "transparent"}
                    color={active ? "#A0BDDB" : "#64748B"}
                  />
                  <span style={{ fontSize: "0.78rem", fontWeight: 600 }}>{starValue}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Personal Notes */}
        <InputField
          label="Personal Notes & Key Takeaways"
          as="textarea"
          rows={3}
          placeholder="Write your thoughts, favorite quotes, or chapter reflections..."
          value={form.notes}
          onChange={(e) => handleChange("notes", e.target.value)}
        />

        {/* Modal Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "10px",
            marginTop: "6px",
            paddingTop: "14px",
            borderTop: "1px solid rgba(255, 255, 255, 0.08)"
          }}
        >
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={saving}>
            {saving ? "Saving..." : initialBook ? "Save Changes" : "Add Book"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}