import { Navigate, useLocation } from "react-router-dom";
import LoadingSpinner from "../../components/common/LoadingSpinner.jsx";
import { useAuth } from "../../context/useAuth.js";

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, loading, sessionError, restoreSession, user } =
    useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner label="Checking your session…" />;
  }

  if (sessionError) {
    return (
      <main className="not-found" role="alert">
        <h1>Session unavailable</h1>
        <p>{sessionError}</p>
        <button className="text-link" type="button" onClick={restoreSession}>
          Try again
        </button>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to={user.role === "teacher" ? "/experiments" : "/dashboard"}
        replace
      />
    );
  }

  return children;
}
