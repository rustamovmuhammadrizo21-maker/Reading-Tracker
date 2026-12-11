import {
  collection,
  doc,
  writeBatch,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../config/firebase";
import { getTodayStr } from "../utils/dateUtils";
import {
  addProgress,
  removeProgress,
  getAppliedPages,
  planSessionEdit
} from "../utils/sessionProgress";

/**
 * Validates reading session inputs and prevents invalid page counts.
 */
export function validateSessionInput(payload, book, existingPagesInSession = 0) {
  if (!payload.bookId || !book) {
    throw new Error("Please choose a book.");
  }

  const dateStr = (payload.dateStr || getTodayStr()).trim();
  if (!dateStr) {
    throw new Error("Please choose a date.");
  }

  if (dateStr > getTodayStr()) {
    throw new Error("The date can't be in the future.");
  }

  const pagesRead = parseInt(payload.pagesRead, 10);
  if (isNaN(pagesRead) || pagesRead <= 0) {
    throw new Error("Please enter how many pages you read.");
  }

  const durationMinutes = parseInt(payload.durationMinutes, 10);
  if (isNaN(durationMinutes) || durationMinutes <= 0) {
    throw new Error("Please enter how many minutes you read.");
  }

  const totalPages = Math.max(1, Number(book.totalPages) || 1);
  const currentBookPage = Math.max(0, (Number(book.currentPage) || 0) - existingPagesInSession);
  const remainingPages = Math.max(0, totalPages - currentBookPage);

  if (remainingPages > 0 && pagesRead > remainingPages) {
    throw new Error(
      `"${book.title}" has only ${remainingPages} pages left.`
    );
  }

  if (remainingPages === 0 && pagesRead > totalPages) {
    throw new Error(
      `This book has only ${totalPages} pages.`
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
 * Saves a new reading session and moves the book forward in one step.
 */
export async function createReadingSession(userId, payload, book) {
  if (!userId) throw new Error("Please sign in first.");

  const cleanSession = validateSessionInput(payload, book, 0);
  const { patch, progressPages } = addProgress(
    book,
    cleanSession.pagesRead,
    cleanSession.dateStr
  );

  const batch = writeBatch(db);
  const sessionRef = doc(collection(db, "readingSessions"));
  batch.set(sessionRef, {
    userId,
    ...cleanSession,
    progressPages,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  batch.update(doc(db, "books", book.id), { ...patch, updatedAt: serverTimestamp() });
  await batch.commit();

  return {
    sessionId: sessionRef.id,
    bookCompletedNow: progressPages > 0 && patch.status === "completed",
    nextPage: patch.currentPage,
    totalPages: Number(book.totalPages) || 1
  };
}

/**
 * Updates a reading session. If it was moved to another book, the old book's
 * progress is rolled back too.
 */
export async function updateReadingSession(sessionId, oldSession, newPayload, book, oldBook = null) {
  if (!sessionId || !oldSession) throw new Error("This reading entry no longer exists.");

  const sameBook = oldSession.bookId === book?.id;
  const cleanSession = validateSessionInput(
    newPayload,
    book,
    sameBook ? getAppliedPages(oldSession) : 0
  );
  const { progressPages, updates } = planSessionEdit(oldSession, cleanSession, book, oldBook);

  const batch = writeBatch(db);
  batch.update(doc(db, "readingSessions", sessionId), {
    ...cleanSession,
    progressPages,
    updatedAt: serverTimestamp()
  });
  updates.forEach(({ bookId, patch }) => {
    batch.update(doc(db, "books", bookId), { ...patch, updatedAt: serverTimestamp() });
  });
  await batch.commit();
}

/**
 * Deletes a reading session and takes its pages back out of the book.
 */
export async function deleteReadingSession(session, book) {
  if (!session?.id) throw new Error("This reading entry no longer exists.");

  const batch = writeBatch(db);
  batch.delete(doc(db, "readingSessions", session.id));
  if (book) {
    batch.update(doc(db, "books", book.id), {
      ...removeProgress(book, getAppliedPages(session)),
      updatedAt: serverTimestamp()
    });
  }
  await batch.commit();
}
