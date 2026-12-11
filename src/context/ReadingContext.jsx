import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  updateDoc,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../config/firebase";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import { calculateReadingStreak } from "../utils/streakEngine";
import { evaluateAchievements, calculateMasteryStatus } from "../utils/achievementEngine";
import {
  getLastNDaysDateStrings,
  getCurrentWeekRange,
  getCurrentMonthRange,
  getTodayStr
} from "../utils/dateUtils";

const ReadingContext = createContext(null);

export function ReadingProvider({ children }) {
  const { user, userProfile } = useAuth();
  const { showToast } = useToast();

  const [books, setBooks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [goals, setGoals] = useState([]);
  const [unlockedMap, setUnlockedMap] = useState({});
  // Which user the data above belongs to; null until the first load finishes.
  const [loadedUid, setLoadedUid] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const requestRef = useRef(0);

  const uid = user?.uid;
  // Only the first load shows placeholders; later refreshes happen quietly.
  const loadingData = Boolean(uid) && loadedUid !== uid;

  const refreshReadingData = useCallback(async () => {
    if (!uid) return;

    const requestId = ++requestRef.current;
    try {
      const [booksSnap, sessionsSnap, goalsSnap, achSnap] = await Promise.all([
        getDocs(query(collection(db, "books"), where("userId", "==", uid))),
        getDocs(query(collection(db, "readingSessions"), where("userId", "==", uid))),
        getDocs(query(collection(db, "readingGoals"), where("userId", "==", uid))),
        getDocs(query(collection(db, "achievements"), where("userId", "==", uid)))
      ]);

      // A newer request (or another user) has replaced this one.
      if (requestId !== requestRef.current) return;

      const loadedBooks = booksSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));

      const loadedSessions = sessionsSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          if (b.dateStr !== a.dateStr) return (b.dateStr || "").localeCompare(a.dateStr || "");
          return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
        });

      const loadedGoals = goalsSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

      const achMap = {};
      achSnap.docs.forEach((d) => {
        const data = d.data();
        if (data.achievementKey) {
          achMap[data.achievementKey] = { id: d.id, ...data };
        }
      });

      setBooks(loadedBooks);
      setSessions(loadedSessions);
      setGoals(loadedGoals);
      setUnlockedMap(achMap);
      setLoadError(false);
      setLoadedUid(uid);
    } catch (error) {
      console.error("Error loading reading data from Firestore:", error);
      if (requestId !== requestRef.current) return;
      setLoadError(true);
    }
  }, [uid]);

  useEffect(() => {
    // State is only set after the network request finishes, never synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshReadingData();
  }, [refreshReadingData]);

  // Calculate Streak & Personal Streak Records
  const streakData = useMemo(() => {
    return calculateReadingStreak(sessions);
  }, [sessions]);

  // Calculate Core Statistics from real Firestore records
  const metrics = useMemo(() => {
    const totalBooks = books.length;
    const currentlyReading = books.filter((b) => b.status === "currently_reading").length;
    const completedBooks = books.filter((b) => b.status === "completed").length;
    const wantToRead = books.filter((b) => b.status === "want_to_read").length;
    const onHold = books.filter((b) => b.status === "on_hold").length;

    const sessionPages = sessions.reduce((sum, s) => sum + (Number(s.pagesRead) || 0), 0);
    const bookProgressPages = books.reduce((sum, b) => sum + (Number(b.currentPage) || 0), 0);
    const totalPagesRead = Math.max(sessionPages, bookProgressPages);

    const totalMinutesRead = sessions.reduce(
      (sum, s) => sum + (Number(s.durationMinutes) || 0),
      0
    );

    const todayStr = getTodayStr();
    const todayPages = streakData.dailyMap[todayStr]?.pages || 0;
    const todayMinutes = streakData.dailyMap[todayStr]?.minutes || 0;

    const weekRange = getCurrentWeekRange();
    const monthRange = getCurrentMonthRange();
    const currentYearPrefix = String(new Date().getFullYear());

    let weeklyPages = 0;
    let monthlyPages = 0;
    let yearlyPages = 0;

    sessions.forEach((s) => {
      const p = Number(s.pagesRead) || 0;
      if (s.dateStr >= weekRange.startDate && s.dateStr <= weekRange.endDate) {
        weeklyPages += p;
      }
      if (s.dateStr >= monthRange.startDate && s.dateStr <= monthRange.endDate) {
        monthlyPages += p;
      }
      if ((s.dateStr || "").startsWith(currentYearPrefix)) {
        yearlyPages += p;
      }
    });

    const yearlyCompletedBooks = books.filter(
      (b) =>
        b.status === "completed" &&
        (!b.completionDate || b.completionDate.startsWith(currentYearPrefix))
    ).length;

    return {
      totalBooks,
      currentlyReading,
      completedBooks,
      wantToRead,
      onHold,
      totalPagesRead,
      totalMinutesRead,
      todayPages,
      todayMinutes,
      weeklyPages,
      monthlyPages,
      yearlyPages,
      yearlyCompletedBooks,
      currentStreak: streakData.currentStreak,
      longestStreak: streakData.longestStreak,
      totalActiveDays: streakData.totalActiveDays,
      lastReadDate: streakData.lastReadDate
    };
  }, [books, sessions, streakData]);

  // Synchronize computed stats with `users/{uid}` in Firestore
  useEffect(() => {
    if (!uid || loadingData || userProfile?.uid !== uid) return;

    const prevStats = userProfile?.stats || {};
    const hasChanged =
      prevStats.currentStreak !== metrics.currentStreak ||
      prevStats.longestStreak !== metrics.longestStreak ||
      prevStats.totalActiveDays !== metrics.totalActiveDays ||
      prevStats.totalBooks !== metrics.totalBooks ||
      prevStats.completedBooks !== metrics.completedBooks ||
      prevStats.totalPagesRead !== metrics.totalPagesRead ||
      prevStats.totalMinutesRead !== metrics.totalMinutesRead;

    if (!hasChanged) return;

    const userRef = doc(db, "users", uid);
    updateDoc(userRef, {
      stats: {
        totalBooks: metrics.totalBooks,
        currentlyReading: metrics.currentlyReading,
        completedBooks: metrics.completedBooks,
        totalPagesRead: metrics.totalPagesRead,
        totalMinutesRead: metrics.totalMinutesRead,
        currentStreak: metrics.currentStreak,
        longestStreak: metrics.longestStreak,
        totalActiveDays: metrics.totalActiveDays,
        lastReadDate: metrics.lastReadDate || null
      },
      updatedAt: serverTimestamp()
    }).catch((err) => {
      console.error("Failed to sync user stats:", err);
    });
  }, [
    uid,
    loadingData,
    userProfile?.uid,
    userProfile?.stats,
    metrics.currentStreak,
    metrics.longestStreak,
    metrics.totalActiveDays,
    metrics.totalBooks,
    metrics.currentlyReading,
    metrics.completedBooks,
    metrics.totalPagesRead,
    metrics.totalMinutesRead,
    metrics.lastReadDate
  ]);

  // Evaluate Achievements & Mastery Rank
  const achievements = useMemo(() => {
    return evaluateAchievements({
      books,
      sessions,
      streakData,
      unlockedMap
    });
  }, [books, sessions, streakData, unlockedMap]);

  const masteryStatus = useMemo(() => {
    return calculateMasteryStatus(achievements);
  }, [achievements]);

  // Persist newly unlocked achievements to Firestore & trigger notification
  useEffect(() => {
    if (!uid || loadingData) return;

    achievements.forEach(async (ach) => {
      if (ach.isUnlocked && !unlockedMap[ach.key]) {
        const docId = `${uid}_${ach.key}`;
        const unlockedDateStr = getTodayStr();

        // Optimistically update local map so we don't duplicate notifications
        setUnlockedMap((prev) => ({
          ...prev,
          [ach.key]: { achievementKey: ach.key, unlockedAt: unlockedDateStr }
        }));

        try {
          await setDoc(
            doc(db, "achievements", docId),
            {
              userId: uid,
              achievementKey: ach.key,
              title: ach.title,
              description: ach.description,
              unlockedAt: unlockedDateStr,
              updatedAt: serverTimestamp()
            },
            { merge: true }
          );

          showToast({
            title: `New award: ${ach.title}`,
            message: ach.description,
            type: "achievement",
            duration: 5500
          });
        } catch (err) {
          console.error("Failed to persist achievement:", err);
        }
      }
    });
  }, [achievements, unlockedMap, uid, loadingData, showToast]);

  const getDailyChartSeries = useCallback(
    (daysCount = 7) => {
      const dateStrings = getLastNDaysDateStrings(daysCount);
      return dateStrings.map((dateStr) => {
        const entry = streakData.dailyMap[dateStr] || { pages: 0, minutes: 0, sessionsCount: 0 };
        const [, month, day] = dateStr.split("-");
        return {
          dateStr,
          label: `${month}/${day}`,
          pages: entry.pages,
          minutes: entry.minutes,
          sessions: entry.sessionsCount
        };
      });
    },
    [streakData.dailyMap]
  );

  const value = {
    books,
    setBooks,
    sessions,
    setSessions,
    goals,
    setGoals,
    achievements,
    masteryStatus,
    streakData,
    metrics,
    loadingData,
    loadError,
    refreshReadingData,
    getDailyChartSeries,
    preferences: userProfile?.preferences || {
      dailyPageGoal: 30,
      weeklyPageGoal: 210,
      monthlyPageGoal: 900,
      yearlyBookGoal: 20
    }
  };

  return <ReadingContext.Provider value={value}>{children}</ReadingContext.Provider>;
}

export function useReading() {
  const context = useContext(ReadingContext);
  if (!context) {
    throw new Error("useReading must be used within a ReadingProvider");
  }
  return context;
}