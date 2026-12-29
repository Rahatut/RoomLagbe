import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

/** Requires a logged-in user and, when `roles` is given, one of those roles. */
export default function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, currentUser } = useApp();

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(currentUser.role)) return <Navigate to="/dashboard" replace />;
  return children;
}
