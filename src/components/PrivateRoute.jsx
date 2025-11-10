import { Navigate } from "react-router-dom";
import { useAuth } from "../state/AuthContext";

export default function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null; // or a loader
  return user ? children : <Navigate to="/login" replace />;
}
