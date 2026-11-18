/**
 * Converts a Date object into a timezone-safe local YYYY-MM-DD string.
 */
export function toLocalDateStr(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Returns today's local date in YYYY-MM-DD format.
 */
export function getTodayStr() {
  return toLocalDateStr(new Date());
}

/**
 * Safely parses a YYYY-MM-DD string into a local Date object at 00:00:00.
 */
export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return new Date();
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 0, 0, 0, 0);
}

/**
 * Adds or subtracts days from a YYYY-MM-DD string and returns the new YYYY-MM-DD string.
 */
export function addDaysToDateStr(dateStr, daysOffset) {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + daysOffset);
  return toLocalDateStr(date);
}

/**
 * Calculates the exact calendar day difference between two YYYY-MM-DD strings (dateA - dateB).
 */
export function diffInCalendarDays(dateStrA, dateStrB) {
  const a = parseLocalDate(dateStrA);
  const b = parseLocalDate(dateStrB);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((a.getTime() - b.getTime()) / msPerDay);
}

/**
 * Formats a YYYY-MM-DD string into a readable label (e.g., "Nov 13, 2026").
 */
export function formatReadableDate(dateStr, options = {}) {
  if (!dateStr) return "—";
  const date = parseLocalDate(dateStr);
  return date.toLocaleDateString("en-US", {
    month: options.shortMonth ? "short" : "long",
    day: "numeric",
    year: "numeric"
  });
}

/**
 * Returns an array of YYYY-MM-DD strings for the last N days (oldest to newest).
 */
export function getLastNDaysDateStrings(n = 7) {
  const today = getTodayStr();
  const result = [];
  for (let i = n - 1; i >= 0; i--) {
    result.push(addDaysToDateStr(today, -i));
  }
  return result;
}

/**
 * Returns start and end YYYY-MM-DD strings for the current week (Monday to Sunday).
 */
export function getCurrentWeekRange() {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 (Sun) to 6 (Sat)
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  return {
    startDate: toLocalDateStr(monday),
    endDate: toLocalDateStr(sunday)
  };
}

/**
 * Returns start and end YYYY-MM-DD strings for the current month.
 */
export function getCurrentMonthRange() {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    startDate: toLocalDateStr(firstDay),
    endDate: toLocalDateStr(lastDay)
  };
}