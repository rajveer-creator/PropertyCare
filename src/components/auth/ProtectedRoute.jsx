import { Navigate, useLocation } from 'react-router-dom';
import { getDashboardPath, useAuth } from '../../hooks/useAuth';

/**
 * Guards routes requiring authentication and strict role authorization.
 */
export function ProtectedRoute({ children, allowedRoles }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-stone-50">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-electric-500 border-t-transparent" />
          Verifying session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const target = getDashboardPath(user.role);
    return <Navigate to={target} replace />;
  }

  return children;
}
