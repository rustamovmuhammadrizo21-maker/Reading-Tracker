import {
  getTodayStr,
  addDaysToDateStr,
  diffInCalendarDays,
  getLastNDaysDateStrings
} from "./dateUtils";

/**
 * Calculates comprehensive reading streak statistics, personal records,
 * streak history runs, and a 14-day visual activity chain.
 */
export function calculateReadingStreak(sessions = []) {
  const dailyMap = {};

  sessions.forEach((session) => {
    const pages = Number(session.pagesRead) || 0;
    const minutes = Number(session.durationMinutes) || 0;
    const dateStr = (session.dateStr || "").trim();

    if (!dateStr || (pages <= 0 && minutes <= 0)) return;

    if (!dailyMap[dateStr]) {
      dailyMap[dateStr] = {
        dateStr,
        pages: 0,
        minutes: 0,
        sessionsCount: 0
      };
    }

    dailyMap[dateStr].pages += pages;
    dailyMap[dateStr].minutes += minutes;
    dailyMap[dateStr].sessionsCount += 1;
  });

  const activeDates = Object.keys(dailyMap).sort();
  const totalActiveDays = activeDates.length;
  const todayStr = getTodayStr();
  const yesterdayStr = addDaysToDateStr(todayStr, -1);

  // Build 14-day visual consistency chain (oldest to newest)
  const last14Dates = getLastNDaysDateStrings(14);
  const recentChain = last14Dates.map((dateStr) => {
    const entry = dailyMap[dateStr];
    return {
      dateStr,
      dayNumber: dateStr.split("-")[2],
      active: Boolean(entry),
      pages: entry?.pages || 0,
      minutes: entry?.minutes || 0,
      isToday: dateStr === todayStr
    };
  });

  // Calculate 30-day consistency percentage
  const last30Dates = getLastNDaysDateStrings(30);
  const activeInLast30 = last30Dates.filter((d) => Boolean(dailyMap[d])).length;
  const consistencyLast30Pct = Math.round((activeInLast30 / 30) * 100);

  if (totalActiveDays === 0) {
    return {
      currentStreak: 0,
      currentStreakStart: null,
      currentStreakEnd: null,
      longestStreak: 0,
      longestStreakStart: null,
      longestStreakEnd: null,
      totalActiveDays: 0,
      lastReadDate: null,
      isReadToday: false,
      streakStatus: "inactive", // "active_today" | "at_risk" | "inactive"
      consistencyLast30Pct: 0,
      activeInLast30: 0,
      bestDayPages: { pages: 0, dateStr: null },
      bestDayMinutes: { minutes: 0, dateStr: null },
      streakHistory: [],
      recentChain,
      dailyMap
    };
  }

  // Personal daily records (Most pages in a day & Most minutes in a day)
  let bestDayPages = { pages: 0, dateStr: null };
  let bestDayMinutes = { minutes: 0, dateStr: null };

  Object.values(dailyMap).forEach((dayEntry) => {
    if (dayEntry.pages > bestDayPages.pages) {
      bestDayPages = { pages: dayEntry.pages, dateStr: dayEntry.dateStr };
    }
    if (dayEntry.minutes > bestDayMinutes.minutes) {
      bestDayMinutes = { minutes: dayEntry.minutes, dateStr: dayEntry.dateStr };
    }
  });

  // Group all active dates into consecutive streak segments
  const segments = [];
  let segStart = activeDates[0];
  let segEnd = activeDates[0];
  let segLength = 1;
  let segPages = dailyMap[activeDates[0]].pages;

  for (let i = 1; i < activeDates.length; i++) {
    const prevDate = activeDates[i - 1];
    const currDate = activeDates[i];
    const diff = diffInCalendarDays(currDate, prevDate);

    if (diff === 1) {
      segEnd = currDate;
      segLength += 1;
      segPages += dailyMap[currDate].pages;
    } else if (diff > 1) {
      segments.push({
        startDate: segStart,
        endDate: segEnd,
        length: segLength,
        totalPages: segPages
      });
      segStart = currDate;
      segEnd = currDate;
      segLength = 1;
      segPages = dailyMap[currDate].pages;
    }
  }

  segments.push({
    startDate: segStart,
    endDate: segEnd,
    length: segLength,
    totalPages: segPages
  });

  // Determine Longest Streak Segment
  let longestSegment = segments[0];
  segments.forEach((seg) => {
    if (seg.length >= longestSegment.length) {
      longestSegment = seg;
    }
  });

  // Determine Current Streak from the most recent segment
  const latestSegment = segments[segments.length - 1];
  const lastReadDate = activeDates[activeDates.length - 1];
  const isReadToday = Boolean(dailyMap[todayStr]);
  const isReadYesterday = Boolean(dailyMap[yesterdayStr]);

  let currentStreak = 0;
  let currentStreakStart = null;
  let currentStreakEnd = null;
  let streakStatus = "inactive";

  if (lastReadDate === todayStr || lastReadDate === yesterdayStr) {
    currentStreak = latestSegment.length;
    currentStreakStart = latestSegment.startDate;
    currentStreakEnd = latestSegment.endDate;
    streakStatus = isReadToday ? "active_today" : "at_risk";
  } else if (isReadToday) {
    // Fallback if future dates exist in logs
    const todaySegment = segments.find(
      (s) => s.startDate <= todayStr && s.endDate >= todayStr
    );
    if (todaySegment) {
      currentStreak = todaySegment.length;
      currentStreakStart = todaySegment.startDate;
      currentStreakEnd = todaySegment.endDate;
      streakStatus = "active_today";
    }
  }

  // Top historical streak runs sorted by length descending
  const streakHistory = [...segments]
    .sort((a, b) => b.length - a.length || b.endDate.localeCompare(a.endDate))
    .slice(0, 5);

  return {
    currentStreak,
    currentStreakStart,
    currentStreakEnd,
    longestStreak: longestSegment.length,
    longestStreakStart: longestSegment.startDate,
    longestStreakEnd: longestSegment.endDate,
    totalActiveDays,
    lastReadDate,
    isReadToday,
    streakStatus,
    consistencyLast30Pct,
    activeInLast30,
    bestDayPages,
    bestDayMinutes,
    streakHistory,
    recentChain,
    dailyMap
  };
}