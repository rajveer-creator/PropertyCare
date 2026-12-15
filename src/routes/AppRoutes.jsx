import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { MainLayout } from '../layouts/MainLayout';
import { GetStartedPage } from '../pages/GetStartedPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { ManagerDashboardPage } from '../pages/ManagerDashboardPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { TenantDashboardPage } from '../pages/TenantDashboardPage';
import { WorkerDashboardPage } from '../pages/WorkerDashboardPage';

/**
 * Application route configuration with role-protected dashboards.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/get-started" element={<GetStartedPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route
        path="/dashboard/manager"
        element={
          <ProtectedRoute allowedRoles={['PROPERTY_MANAGER']}>
            <ManagerDashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/tenant"
        element={
          <ProtectedRoute allowedRoles={['TENANT']}>
            <TenantDashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/worker"
        element={
          <ProtectedRoute allowedRoles={['WORKER']}>
            <WorkerDashboardPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
