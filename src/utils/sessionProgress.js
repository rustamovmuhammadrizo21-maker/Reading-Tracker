/**
 * Pure helpers that work out how a reading session moves a book's progress.
 * Every session stores `progressPages`: how many pages it really moved the book
 * forward. Re-reading a finished book moves it 0 pages, so deleting that session
 * must not un-finish the book.
 */

const toCount = (value) => Math.max(0, Number(value) || 0);
const getTotal = (book) => Math.max(1, Number(book.totalPages) || 1);

/** Pages this session added to its book (older sessions only have `pagesRead`). */
export function getAppliedPages(session) {
  return toCount(session?.progressPages ?? session?.pagesRead);
}

/** Moves a book forward. Returns the fields to save and the pages really added. */
export function addProgress(book, pages, dateStr) {
  const total = getTotal(book);
  const prev = Math.min(total, toCount(book.currentPage));
  const next = Math.min(total, prev + toCount(pages));
  const finished = next >= total;

  return {
    progressPages: next - prev,
    patch: {
      currentPage: next,
      status: finished ? "completed" : "currently_reading",
      startDate: book.startDate || dateStr,
      completionDate: finished ? book.completionDate || dateStr : ""
    }
  };
}

/** Takes a session's pages back out of a book. Returns the fields to save. */
export function removeProgress(book, pages) {
  const total = getTotal(book);
  const next = Math.max(0, toCount(book.currentPage) - toCount(pages));
  let status = book.status;
  let completionDate = book.completionDate || "";

  if (book.status === "completed" && next < total) {
    status = next > 0 ? "currently_reading" : "want_to_read";
    completionDate = "";
  }

  return { currentPage: next, status, completionDate };
}

/**
 * Works out every book change needed when a session is edited.
 * Handles the session being moved from one book to another.
 */
export function planSessionEdit(oldSession, newSession, newBook, oldBook) {
  const oldPages = getAppliedPages(oldSession);

  if (oldSession.bookId !== newBook.id) {
    const added = addProgress(newBook, newSession.pagesRead, newSession.dateStr);
    const updates = [{ bookId: newBook.id, patch: added.patch }];
    if (oldBook) {
      updates.push({ bookId: oldBook.id, patch: removeProgress(oldBook, oldPages) });
    }
    return { progressPages: added.progressPages, updates };
  }

  // Same book and same page count (e.g. only notes changed): leave the book alone.
  if (Number(oldSession.pagesRead) === newSession.pagesRead) {
    return { progressPages: oldPages, updates: [] };
  }

  const base = { ...newBook, currentPage: toCount(newBook.currentPage) - oldPages };
  const added = addProgress(base, newSession.pagesRead, newSession.dateStr);
  if (newBook.status === "on_hold" && added.patch.status !== "completed") {
    added.patch.status = "on_hold";
  }
  return {
    progressPages: added.progressPages,
    updates: [{ bookId: newBook.id, patch: added.patch }]
  };
}
