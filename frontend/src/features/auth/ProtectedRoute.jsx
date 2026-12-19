import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth.js";

export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}
