import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { useAuth } from "./context/useAuth.js";
import DashboardPage from "./pages/DashboardPage.jsx";
import ExperimentsPage from "./pages/ExperimentsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ProtectedRoute from "./features/auth/ProtectedRoute.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ExperimentWorkspace from "./features/stateMachine/ExperimentWorkspace.jsx";
import TeacherDashboardPage from "./features/teacher/TeacherDashboardPage.jsx";
import PostLabSummaryPage from "./pages/PostLabSummaryPage.jsx";

function TeacherDashboardForAccount() {
  const { user } = useAuth();

  return <TeacherDashboardPage key={user?.id ?? user?._id ?? user?.email} />;
}

function NotFoundPage() {
  return (
    <main className="not-found">
      <span className="eyebrow">PAGE NOT FOUND</span>
      <h1>This page is off the map.</h1>
      <p>Let’s get you back to your learning space.</p>
      <Link className="button button-primary" to="/dashboard">
        Go to dashboard <span aria-hidden="true">→</span>
      </Link>
    </main>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher-dashboard"
              element={
                <ProtectedRoute allowedRoles={["teacher"]}>
                  <TeacherDashboardForAccount />
                </ProtectedRoute>
              }
            />
            <Route path="/experiments" element={<ExperimentsPage />} />
            <Route
              path="/experiments/:experimentSlug/summary"
              element={
                <ProtectedRoute allowedRoles={["student"]}>
                  <PostLabSummaryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/experiments/:experimentId/workspace"
              element={<ExperimentWorkspace />}
            />
            <Route
              path="/step-tracker-preview"
              element={<Navigate to="/experiments/ohms-law/workspace" replace />}
            />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
