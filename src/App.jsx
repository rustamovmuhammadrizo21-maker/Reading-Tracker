import { lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import AppLayout from "./components/layout/AppLayout";
import { ReadingProvider } from "./context/ReadingContext";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";

// Loaded only when the page is opened, so the first visit is fast.
const LibraryPage = lazy(() => import("./pages/LibraryPage"));
const SessionsPage = lazy(() => import("./pages/SessionsPage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const GoalsPage = lazy(() => import("./pages/GoalsPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const AchievementsPage = lazy(() => import("./pages/AchievementsPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));

export default function App() {
  return (
    <ReadingProvider>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </ReadingProvider>
  );
}