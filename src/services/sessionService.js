import {
  collection,
  doc,
  writeBatch,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../config/firebase";
import { getTodayStr } from "../utils/dateUtils";

/**
 * Validates reading session inputs and prevents invalid page counts.
 */
export function validateSessionInput(payload, book, existingPagesInSession = 0) {
  if (!payload.bookId || !book) {
    throw new Error("Please select a valid book from your library.");
  }

  const dateStr = (payload.dateStr || getTodayStr()).trim();
  if (!dateStr) {
    throw new Error("Please select a valid session date.");
  }

  const pagesRead = parseInt(payload.pagesRead, 10);
  if (isNaN(pagesRead) || pagesRead <= 0) {
    throw new Error("Pages read must be a positive number greater than 0.");
  }

  const durationMinutes = parseInt(payload.durationMinutes, 10);
  if (isNaN(durationMinutes) || durationMinutes <= 0) {
    throw new Error("Reading duration must be at least 1 minute.");
  }

  const totalPages = Math.max(1, Number(book.totalPages) || 1);
  const currentBookPage = Math.max(0, (Number(book.currentPage) || 0) - existingPagesInSession);
  const remainingPages = Math.max(0, totalPages - currentBookPage);

  if (remainingPages > 0 && pagesRead > remainingPages) {
    throw new Error(
      `Invalid page count: "${book.title}" only has ${remainingPages} pages remaining (Total: ${totalPages}).`
    );
  }

  if (remainingPages === 0 && pagesRead > totalPages) {
    throw new Error(
      `Pages read (${pagesRead}) cannot exceed the book's total pages (${totalPages}).`
    );
  }

  return {
    bookId: book.id,
    bookTitle: book.title,
    bookAuthor: book.author || "",
    dateStr,
    pagesRead,
    durationMinutes,
    notes: (payload.notes || "").trim()
  };
}

/**
 * Logs a new reading session and atomically updates the book's progress and status.
 */
export async function createReadingSession(userId, payload, book) {
  if (!userId) throw new Error("Authentication is required.");

  const cleanSession = validateSessionInput(payload, book, 0);
  const batch = writeBatch(db);

  // 1. Create new session document reference
  const sessionRef = doc(collection(db, "readingSessions"));
  batch.set(sessionRef, {
    userId,
    ...cleanSession,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  // 2. Calculate updated book progress & status
  const totalPages = Math.max(1, Number(book.totalPages) || 1);
  const prevPage = Math.max(0, Number(book.currentPage) || 0);
  const nextPage = Math.min(totalPages, prevPage + cleanSession.pagesRead);

  let nextStatus = book.status;
  let startDate = book.startDate || cleanSession.dateStr;
  let completionDate = book.completionDate || "";

  if (nextPage >= totalPages) {
    nextStatus = "completed";
    completionDate = cleanSession.dateStr;
  } else if (book.status === "want_to_read" || book.status === "on_hold") {
    nextStatus = "currently_reading";
  }

  const bookRef = doc(db, "books", book.id);
  batch.update(bookRef, {
    currentPage: nextPage,
    status: nextStatus,
    startDate,
    completionDate,
    updatedAt: serverTimestamp()
  });

  await batch.commit();

  return {
    sessionId: sessionRef.id,
    bookCompletedNow: prevPage < totalPages && nextPage >= totalPages,
    nextPage,
    totalPages
  };
}

/**
 * Updates an existing reading session and adjusts the associated book's current page.
 */
export async function updateReadingSession(sessionId, oldSession, newPayload, book) {
  if (!sessionId || !oldSession) throw new Error("Session reference is missing.");

  const oldPages = Number(oldSession.pagesRead) || 0;
  const cleanSession = validateSessionInput(newPayload, book, oldPages);

  const batch = writeBatch(db);
  const sessionRef = doc(db, "readingSessions", sessionId);

  batch.update(sessionRef, {
    ...cleanSession,
    updatedAt: serverTimestamp()
  });

  if (book) {
    const totalPages = Math.max(1, Number(book.totalPages) || 1);
    const basePage = Math.max(0, (Number(book.currentPage) || 0) - oldPages);
    const nextPage = Math.min(totalPages, Math.max(0, basePage + cleanSession.pagesRead));

    let nextStatus = book.status;
    let completionDate = book.completionDate || "";

    if (nextPage >= totalPages) {
      nextStatus = "completed";
      if (!completionDate) completionDate = cleanSession.dateStr;
    } else if (nextPage > 0 && book.status === "completed") {
      nextStatus = "currently_reading";
      completionDate = "";
    }

    const bookRef = doc(db, "books", book.id);
    batch.update(bookRef, {
      currentPage: nextPage,
      status: nextStatus,
      completionDate,
      updatedAt: serverTimestamp()
    });
  }

  await batch.commit();
}

/**
 * Deletes a reading session and rolls back the book's page progress safely.
 */
export async function deleteReadingSession(session, book) {
  if (!session?.id) throw new Error("Session ID is required.");

  const batch = writeBatch(db);
  const sessionRef = doc(db, "readingSessions", session.id);
  batch.delete(sessionRef);

  if (book) {
    const totalPages = Math.max(1, Number(book.totalPages) || 1);
    const currentPage = Math.max(0, Number(book.currentPage) || 0);
    const sessionPages = Math.max(0, Number(session.pagesRead) || 0);
    const nextPage = Math.max(0, currentPage - sessionPages);

    let nextStatus = book.status;
    let completionDate = book.completionDate || "";

    if (book.status === "completed" && nextPage < totalPages) {
      nextStatus = nextPage > 0 ? "currently_reading" : "want_to_read";
      completionDate = "";
    }

    const bookRef = doc(db, "books", book.id);
    batch.update(bookRef, {
      currentPage: nextPage,
      status: nextStatus,
      completionDate,
      updatedAt: serverTimestamp()
    });
  }

  await batch.commit();
}