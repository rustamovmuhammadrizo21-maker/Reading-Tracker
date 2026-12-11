import { Link, useOutletContext } from "react-router-dom";
import { BookOpen, Check, Flame, Plus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useReading } from "../context/ReadingContext";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import ProgressBar from "../components/ui/ProgressBar";
import Skeleton from "../components/ui/Skeleton";
import { parseLocalDate } from "../utils/dateUtils";

const STEPS = [
  { title: "Add a book", text: "Write its name, author and number of pages." },
  { title: "Read", text: "Read as much as you like, whenever you like." },
  { title: "Save your page", text: "Tell us what page you stopped on. We count the rest." }
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function getProgress(book) {
  const total = Math.max(1, Number(book.totalPages) || 1);
  const current = Math.min(total, Number(book.currentPage) || 0);
  return { total, current, pct: Math.round((current / total) * 100) };
}

function FirstSteps({ onAddBook }) {
  return (
    <GlassCard padding="28px">
      <h2 className="card-title">Start in 3 easy steps</h2>
      <ol className="steps">
        {STEPS.map((step, i) => (
          <li key={step.title} className="step">
            <span className="step-number">{i + 1}</span>
            <div>
              <div className="step-title">{step.title}</div>
              <p className="muted">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Button size="lg" icon={Plus} onClick={onAddBook}>Add my first book</Button>
    </GlassCard>
  );
}

function CurrentBook({ book, onRead }) {
  const { total, current, pct } = getProgress(book);
  const isNew = book.status !== "currently_reading";

  return (
    <GlassCard padding="28px">
      <div className="eyebrow">{isNew ? "Next book to read" : "You are reading"}</div>
      <div className="current-book">
        <div className="cover">
          {book.coverUrl ? (
            <img
              src={book.coverUrl}
              alt=""
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <BookOpen size={30} />
          )}
        </div>
        <div className="current-book-info">
          <h2 className="book-title">{book.title}</h2>
          <p className="muted">{book.author}</p>
          <div className="row-between">
            <span>Page {current} of {total}</span>
            <strong>{pct}%</strong>
          </div>
          <ProgressBar value={pct} label={`Progress in ${book.title}`} />
        </div>
      </div>
      <Button size="lg" fullWidth icon={Plus} onClick={() => onRead(book.id)}>
        {isNew ? "Start reading" : "Add today's reading"}
      </Button>
    </GlassCard>
  );
}

export default function DashboardPage() {
  const { user, userProfile } = useAuth();
  const { books, metrics, preferences, streakData, loadingData } = useReading();
  const { openReading, openAddBook } = useOutletContext();

  if (loadingData) {
    return (
      <div className="home">
        <Skeleton height="56px" width="280px" />
        <Skeleton height="260px" />
        <Skeleton height="180px" />
      </div>
    );
  }

  const name = userProfile?.displayName || user?.displayName || "Reader";
  const readingNow = books.filter((b) => b.status === "currently_reading");
  const mainBook = readingNow[0] || books.find((b) => b.status === "want_to_read");
  const otherBooks = readingNow.slice(1, 4);

  const goal = Math.max(1, Number(preferences?.dailyPageGoal) || 30);
  const pagesLeft = goal - metrics.todayPages;
  const streak = metrics.currentStreak;
  const week = streakData.recentChain.slice(-7);

  return (
    <div className="home">
      <div>
        <h1 className="page-title">{getGreeting()}, {name}!</h1>
        {books.length > 0 && (
          <p className="page-subtitle">
            {metrics.todayPages === 0
              ? "You haven't read yet today. Even a few pages count."
              : pagesLeft > 0
                ? `Nice! Only ${pagesLeft} more ${pagesLeft === 1 ? "page" : "pages"} to reach today's goal.`
                : "Well done! You reached today's goal. 🎉"}
          </p>
        )}
      </div>

      {books.length === 0 && <FirstSteps onAddBook={openAddBook} />}

      {mainBook && <CurrentBook book={mainBook} onRead={openReading} />}

      {books.length > 0 && !mainBook && (
        <GlassCard padding="28px">
          <h2 className="card-title">What will you read next?</h2>
          <p className="muted spaced">Add a new book to keep going.</p>
          <Button size="lg" icon={Plus} onClick={openAddBook}>Add a book</Button>
        </GlassCard>
      )}

      {otherBooks.length > 0 && (
        <GlassCard padding="22px 28px">
          <h2 className="card-title">Also reading</h2>
          {otherBooks.map((book) => {
            const { total, current } = getProgress(book);
            return (
              <div key={book.id} className="book-row">
                <div className="truncate">
                  <div className="step-title truncate">{book.title}</div>
                  <div className="muted">Page {current} of {total}</div>
                </div>
                <Button variant="outline" size="sm" icon={Plus} onClick={() => openReading(book.id)}>
                  Add reading
                </Button>
              </div>
            );
          })}
        </GlassCard>
      )}

      {books.length > 0 && (
        <div className="home-pair">
          <GlassCard padding="24px">
            <div className="row-between">
              <h2 className="card-title">Today&apos;s goal</h2>
              <Link to="/goals" className="text-link">Change</Link>
            </div>
            <p className="big-number">
              {metrics.todayPages} <span className="muted">of {goal} pages</span>
            </p>
            <ProgressBar value={(metrics.todayPages / goal) * 100} label="Today's goal" />
          </GlassCard>

          <GlassCard padding="24px">
            <div className="row-between">
              <h2 className="card-title">This week</h2>
              <span className="streak"><Flame size={17} /> {streak} {streak === 1 ? "day" : "days"} in a row</span>
            </div>
            <div className="week">
              {week.map((day) => (
                <div key={day.dateStr} className="week-day">
                  <span
                    className={`week-dot${day.active ? " is-active" : ""}${day.isToday ? " is-today" : ""}`}
                    title={`${day.pages} pages`}
                  >
                    {day.active && <Check size={16} />}
                  </span>
                  <span className="muted">
                    {day.isToday
                      ? "Today"
                      : parseLocalDate(day.dateStr).toLocaleDateString("en-US", { weekday: "short" })}
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
