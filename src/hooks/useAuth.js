import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const ROLE_ROUTES = {
  PROPERTY_MANAGER: '/dashboard/manager',
  TENANT: '/dashboard/tenant',
  WORKER: '/dashboard/worker',
};

/**
 * Returns the default dashboard path for a given user role.
 */
export function getDashboardPath(role) {
  return ROLE_ROUTES[role] || '/login';
}

/**
 * Hook to access authentication state and actions.
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
