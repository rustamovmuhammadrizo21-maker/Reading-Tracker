export const ACHIEVEMENTS_CATALOG = [
  {
    key: "first_book",
    title: "First Book",
    description: "Complete your very first book in your personal library.",
    category: "Reading Milestone",
    iconName: "BookCheck",
    targetValue: 1,
    unit: "book",
    points: 100
  },
  {
    key: "bookworm",
    title: "Bookworm",
    description: "Complete 5 books and establish a strong reading habit.",
    category: "Reading Milestone",
    iconName: "Award",
    targetValue: 5,
    unit: "books",
    points: 250
  },
  {
    key: "literary_scholar",
    title: "Literary Scholar",
    description: "Complete 15 books across your personal library.",
    category: "Reading Milestone",
    iconName: "Crown",
    targetValue: 15,
    unit: "books",
    points: 500
  },
  {
    key: "knowledge_seeker",
    title: "Knowledge Seeker",
    description: "Read a cumulative total of 1,000 pages across your sessions.",
    category: "Volume",
    iconName: "FileText",
    targetValue: 1000,
    unit: "pages",
    points: 300
  },
  {
    key: "grand_archivist",
    title: "Grand Archivist",
    description: "Read a cumulative total of 5,000 pages.",
    category: "Volume",
    iconName: "Sparkles",
    targetValue: 5000,
    unit: "pages",
    points: 750
  },
  {
    key: "dedicated_reader",
    title: "Dedicated Reader",
    description: "Maintain an active reading streak for 7 consecutive days.",
    category: "Consistency",
    iconName: "Flame",
    targetValue: 7,
    unit: "days",
    points: 250
  },
  {
    key: "consistent_reader",
    title: "Consistent Reader",
    description: "Read consistently for 30 consecutive days without missing a day.",
    category: "Consistency",
    iconName: "Zap",
    targetValue: 30,
    unit: "days",
    points: 800
  },
  {
    key: "marathon_reader",
    title: "Marathon Reader",
    description: "Read 100 or more pages within a single calendar day.",
    category: "Intensity",
    iconName: "Compass",
    targetValue: 100,
    unit: "pages/day",
    points: 300
  },
  {
    key: "library_builder",
    title: "Library Builder",
    description: "Curate and add 20 books to your personal library.",
    category: "Collection",
    iconName: "Library",
    targetValue: 20,
    unit: "books",
    points: 250
  },
  {
    key: "genre_explorer",
    title: "Genre Explorer",
    description: "Add books from at least 4 distinct categories/genres to your library.",
    category: "Collection",
    iconName: "Layers",
    targetValue: 4,
    unit: "genres",
    points: 150
  },
  {
    key: "deep_focus",
    title: "Deep Focus",
    description: "Accumulate 600 minutes (10 hours) of focused reading time.",
    category: "Endurance",
    iconName: "Clock",
    targetValue: 600,
    unit: "minutes",
    points: 250
  },
  {
    key: "master_of_time",
    title: "Master of Time",
    description: "Accumulate 3,000 minutes (50 hours) of lifetime reading time.",
    category: "Endurance",
    iconName: "Trophy",
    targetValue: 3000,
    unit: "minutes",
    points: 600
  }
];

/**
 * Evaluates all achievements against actual books, sessions, and streak records.
 */
export function evaluateAchievements({
  books = [],
  sessions = [],
  streakData = {},
  unlockedMap = {}
}) {
  const totalBooks = books.length;
  const completedBooks = books.filter((b) => b.status === "completed").length;

  const uniqueGenres = new Set(
    books.map((b) => (b.genre || "").trim()).filter(Boolean)
  ).size;

  const sessionPages = sessions.reduce((sum, s) => sum + (Number(s.pagesRead) || 0), 0);
  const bookPages = books.reduce((sum, b) => sum + (Number(b.currentPage) || 0), 0);
  const totalPagesRead = Math.max(sessionPages, bookPages);

  const totalMinutesRead = sessions.reduce(
    (sum, s) => sum + (Number(s.durationMinutes) || 0),
    0
  );

  const bestStreak = Math.max(
    streakData.longestStreak || 0,
    streakData.currentStreak || 0
  );

  const dailyMap = streakData.dailyMap || {};
  const maxPagesInSingleDay = Object.values(dailyMap).reduce(
    (max, d) => Math.max(max, d.pages || 0),
    0
  );

  const metricByKey = {
    first_book: completedBooks,
    bookworm: completedBooks,
    literary_scholar: completedBooks,
    knowledge_seeker: totalPagesRead,
    grand_archivist: totalPagesRead,
    dedicated_reader: bestStreak,
    consistent_reader: bestStreak,
    marathon_reader: maxPagesInSingleDay,
    library_builder: totalBooks,
    genre_explorer: uniqueGenres,
    deep_focus: totalMinutesRead,
    master_of_time: totalMinutesRead
  };

  return ACHIEVEMENTS_CATALOG.map((item) => {
    const currentValue = metricByKey[item.key] || 0;
    const isUnlocked =
      currentValue >= item.targetValue || Boolean(unlockedMap[item.key]);
    const progressPct = Math.min(
      100,
      Math.round((currentValue / item.targetValue) * 100)
    );

    return {
      ...item,
      currentValue,
      remainingValue: Math.max(0, item.targetValue - currentValue),
      isUnlocked,
      unlockedAt: unlockedMap[item.key]?.unlockedAt || null,
      progressPct
    };
  });
}

/**
 * Calculates the user's subtle Mastery Rank based on unlocked achievement points.
 */
export function calculateMasteryStatus(achievements = []) {
  const totalPossiblePoints = achievements.reduce((s, a) => s + (a.points || 0), 0);
  const earnedPoints = achievements
    .filter((a) => a.isUnlocked)
    .reduce((s, a) => s + (a.points || 0), 0);

  const tiers = [
    { min: 0, title: "Initiate Reader", level: 1, nextMin: 250 },
    { min: 250, title: "Focused Reader", level: 2, nextMin: 700 },
    { min: 700, title: "Dedicated Scholar", level: 3, nextMin: 1500 },
    { min: 1500, title: "Literary Master", level: 4, nextMin: 2800 },
    { min: 2800, title: "Grand Bibliophile", level: 5, nextMin: totalPossiblePoints }
  ];

  let currentTier = tiers[0];
  for (const tier of tiers) {
    if (earnedPoints >= tier.min) {
      currentTier = tier;
    }
  }

  const tierSpan = Math.max(1, currentTier.nextMin - currentTier.min);
  const tierProgress = Math.min(
    100,
    Math.round(((earnedPoints - currentTier.min) / tierSpan) * 100)
  );

  return {
    title: currentTier.title,
    level: currentTier.level,
    earnedPoints,
    totalPossiblePoints,
    nextTierPoints: currentTier.nextMin,
    tierProgress
  };
}