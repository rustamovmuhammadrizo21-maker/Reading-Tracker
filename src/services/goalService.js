import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../config/firebase";
import {
  getTodayStr,
  getCurrentWeekRange,
  getCurrentMonthRange,
  addDaysToDateStr
} from "../utils/dateUtils";

export const GOAL_TYPES = [
  {
    value: "daily_pages",
    label: "Daily Page Goal",
    defaultMetric: "pages",
    description: "Read a target number of pages today"
  },
  {
    value: "weekly_pages",
    label: "Weekly Page Goal",
    defaultMetric: "pages",
    description: "Read a target number of pages this week"
  },
  {
    value: "monthly_pages",
    label: "Monthly Reading Goal",
    defaultMetric: "pages",
    description: "Read a target number of pages this month"
  },
  {
    value: "yearly_books",
    label: "Yearly Book Completion Goal",
    defaultMetric: "books",
    description: "Complete a target number of books this year"
  },
  {
    value: "custom_pages",
    label: "Custom Page Target",
    defaultMetric: "pages",
    description: "Custom page goal over your chosen date range"
  },
  {
    value: "custom_books",
    label: "Custom Book Target",
    defaultMetric: "books",
    description: "Finish a specific number of books by a deadline"
  },
  {
    value: "custom_minutes",
    label: "Custom Reading Time Goal",
    defaultMetric: "minutes",
    description: "Accumulate focused reading minutes in a date range"
  }
];

/**
 * Returns default startDate and endDate for a chosen goal type.
 */
export function getDefaultDatesForGoalType(type) {
  const today = getTodayStr();
  const year = new Date().getFullYear();

  switch (type) {
    case "daily_pages":
      return { startDate: today, endDate: today };
    case "weekly_pages":
      return getCurrentWeekRange();
    case "monthly_pages":
      return getCurrentMonthRange();
    case "yearly_books":
      return { startDate: `${year}-01-01`, endDate: `${year}-12-31` };
    default:
      return { startDate: today, endDate: addDaysToDateStr(today, 30) };
  }
}

/**
 * Validates and normalizes goal input before saving to Firestore.
 */
export function validateGoalPayload(payload) {
  const title = (payload.title || "").trim();
  if (!title) {
    throw new Error("Please enter a goal title.");
  }

  const type = payload.type || "custom_pages";
  const foundType = GOAL_TYPES.find((t) => t.value === type);
  const metric = payload.metric || foundType?.defaultMetric || "pages";

  const targetValue = parseInt(payload.targetValue, 10);
  if (isNaN(targetValue) || targetValue <= 0) {
    throw new Error("Target value must be a positive number greater than 0.");
  }

  const defaultDates = getDefaultDatesForGoalType(type);
  const startDate = (payload.startDate || defaultDates.startDate).trim();
  const endDate = (payload.endDate || defaultDates.endDate).trim();

  if (endDate < startDate) {
    throw new Error("End date cannot be earlier than the start date.");
  }

  return {
    title,
    type,
    metric,
    targetValue,
    startDate,
    endDate,
    notes: (payload.notes || "").trim()
  };
}

/**
 * Creates a new reading goal document in Firestore.
 */
export async function createGoalInFirestore(userId, payload) {
  if (!userId) throw new Error("Authentication required.");
  const cleanGoal = validateGoalPayload(payload);

  const docRef = await addDoc(collection(db, "readingGoals"), {
    userId,
    ...cleanGoal,
    notifiedCompletion: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  return {
    id: docRef.id,
    userId,
    ...cleanGoal
  };
}

/**
 * Updates an existing reading goal in Firestore.
 */
export async function updateGoalInFirestore(goalId, payload) {
  if (!goalId) throw new Error("Goal ID is required.");
  const cleanGoal = validateGoalPayload(payload);

  const goalRef = doc(db, "readingGoals", goalId);
  await updateDoc(goalRef, {
    ...cleanGoal,
    updatedAt: serverTimestamp()
  });

  return {
    id: goalId,
    ...cleanGoal
  };
}

/**
 * Marks a goal as having triggered its completion notification.
 */
export async function markGoalCompletionNotified(goalId) {
  if (!goalId) return;
  const goalRef = doc(db, "readingGoals", goalId);
  await updateDoc(goalRef, {
    notifiedCompletion: true,
    completedAt: getTodayStr(),
    updatedAt: serverTimestamp()
  });
}

/**
 * Deletes a reading goal from Firestore.
 */
export async function deleteGoalFromFirestore(goalId) {
  if (!goalId) throw new Error("Goal ID is required.");
  const goalRef = doc(db, "readingGoals", goalId);
  await deleteDoc(goalRef);
}

/**
 * Evaluates a goal's live progress from actual Firestore books and sessions.
 */
export function evaluateGoalProgress(goal, books = [], sessions = []) {
  const start = goal.startDate || "0000-01-01";
  const end = goal.endDate || "9999-12-31";
  const targetValue = Math.max(1, Number(goal.targetValue) || 1);
  const todayStr = getTodayStr();

  let currentValue = 0;

  if (goal.metric === "books") {
    currentValue = books.filter((b) => {
      if (b.status !== "completed") return false;
      const compDate = b.completionDate || todayStr;
      return compDate >= start && compDate <= end;
    }).length;
  } else if (goal.metric === "minutes") {
    currentValue = sessions
      .filter((s) => s.dateStr >= start && s.dateStr <= end)
      .reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);
  } else {
    currentValue = sessions
      .filter((s) => s.dateStr >= start && s.dateStr <= end)
      .reduce((sum, s) => sum + (Number(s.pagesRead) || 0), 0);
  }

  const progressPct = Math.min(100, Math.round((currentValue / targetValue) * 100));
  const isCompleted = currentValue >= targetValue;
  const isExpired = !isCompleted && end < todayStr;

  return {
    ...goal,
    currentValue,
    targetValue,
    progressPct,
    isCompleted,
    isExpired,
    remainingValue: Math.max(0, targetValue - currentValue)
  };
}