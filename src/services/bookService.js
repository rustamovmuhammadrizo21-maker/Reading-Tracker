import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../config/firebase";
import { getTodayStr } from "../utils/dateUtils";

export const BOOK_STATUSES = [
  { value: "currently_reading", label: "Currently Reading" },
  { value: "want_to_read", label: "Want to Read" },
  { value: "completed", label: "Completed" },
  { value: "on_hold", label: "On Hold" }
];

export const BOOK_GENRES = [
  "Fiction",
  "Non-Fiction",
  "Self-Improvement",
  "Business & Finance",
  "Technology & CS",
  "Science & Philosophy",
  "Biography & History",
  "Fantasy & Sci-Fi",
  "Psychology",
  "Classic Literature",
  "Other"
];

/**
 * Validates and normalizes book payload before saving to Firestore.
 */
export function validateAndNormalizeBook(payload) {
  const title = (payload.title || "").trim();
  const author = (payload.author || "").trim();

  if (!title) {
    throw new Error("Book title is required.");
  }
  if (!author) {
    throw new Error("Author name is required.");
  }

  const totalPages = Math.max(1, parseInt(payload.totalPages, 10) || 0);
  if (!payload.totalPages || totalPages < 1) {
    throw new Error("Total pages must be a valid number greater than 0.");
  }

  let currentPage = Math.max(0, parseInt(payload.currentPage, 10) || 0);
  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  let status = payload.status || "want_to_read";
  let startDate = payload.startDate || "";
  let completionDate = payload.completionDate || "";
  const todayStr = getTodayStr();

  // Synchronize status and page counts automatically
  if (status === "completed") {
    currentPage = totalPages;
    if (!completionDate) completionDate = todayStr;
    if (!startDate) startDate = todayStr;
  } else if (currentPage === totalPages && totalPages > 0) {
    status = "completed";
    if (!completionDate) completionDate = todayStr;
  } else if (status === "currently_reading" && !startDate) {
    startDate = todayStr;
  } else if (status === "want_to_read") {
    currentPage = 0;
  }

  const rating = Math.min(5, Math.max(0, Number(payload.rating) || 0));
  const publicationYear = payload.publicationYear
    ? String(payload.publicationYear).trim()
    : "";

  return {
    title,
    author,
    coverUrl: (payload.coverUrl || "").trim(),
    genre: payload.genre || "Fiction",
    publicationYear,
    totalPages,
    currentPage,
    status,
    startDate,
    completionDate,
    rating,
    notes: (payload.notes || "").trim()
  };
}

/**
 * Creates a new book document in Firestore.
 */
export async function createBookInFirestore(userId, bookData) {
  if (!userId) throw new Error("Authentication required to add a book.");
  const cleanData = validateAndNormalizeBook(bookData);

  const docRef = await addDoc(collection(db, "books"), {
    userId,
    ...cleanData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  return {
    id: docRef.id,
    userId,
    ...cleanData
  };
}

/**
 * Updates an existing book document in Firestore.
 */
export async function updateBookInFirestore(bookId, bookData) {
  if (!bookId) throw new Error("Book ID is required.");
  const cleanData = validateAndNormalizeBook(bookData);

  const bookRef = doc(db, "books", bookId);
  await updateDoc(bookRef, {
    ...cleanData,
    updatedAt: serverTimestamp()
  });

  return {
    id: bookId,
    ...cleanData
  };
}

/**
 * Deletes a book document from Firestore.
 */
export async function deleteBookFromFirestore(bookId) {
  if (!bookId) throw new Error("Book ID is required.");
  const bookRef = doc(db, "books", bookId);
  await deleteDoc(bookRef);
}