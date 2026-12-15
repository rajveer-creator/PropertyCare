import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { AnalyticsSection } from '../components/manager/AnalyticsSection';
import { ComplaintsSection } from '../components/manager/ComplaintsSection';
import { ManagerLayout } from '../components/manager/ManagerLayout';
import { OverviewSection } from '../components/manager/OverviewSection';
import { PropertiesSection } from '../components/manager/PropertiesSection';
import { SettingsSection } from '../components/manager/SettingsSection';
import { TasksSection } from '../components/manager/TasksSection';
import { TenantsSection } from '../components/manager/TenantsSection';
import { WorkersSection } from '../components/manager/WorkersSection';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../utils/api';

/**
 * Full Property Manager Dashboard orchestrating all 8 operational sections.
 */
export function ManagerDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('overview');
  const [dashboardData, setDashboardData] = useState(null);
  const [properties, setProperties] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      const [dashRes, propRes, workerRes, tenantRes] = await Promise.all([
        apiRequest('/api/v1/dashboard/manager'),
        apiRequest('/api/v1/properties'),
        apiRequest('/api/v1/users/workers'),
        apiRequest('/api/v1/users/tenants'),
      ]);

      setDashboardData(dashRes);
      setProperties(propRes.properties || []);
      setWorkers(workerRes.workers || []);
      setMemberships(tenantRes.memberships || []);
    } catch (err) {
      setError(err.message || 'Unable to load manager dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <ManagerLayout
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      user={user}
      onLogout={handleLogout}
      onRefresh={() => loadAll({ silent: true })}
      isRefreshing={refreshing}
    >
      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[45vh] items-center justify-center">
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-electric-500 border-t-transparent" />
            Loading portfolio operations...
          </div>
        </div>
      ) : (
        <>
          {activeSection === 'overview' && (
            <OverviewSection
              dashboardData={dashboardData}
              properties={properties}
              onNavigateSection={setActiveSection}
            />
          )}
          {activeSection === 'properties' && (
            <PropertiesSection
              properties={properties}
              onDataChanged={() => loadAll({ silent: true })}
            />
          )}
          {activeSection === 'tenants' && (
            <TenantsSection
              memberships={memberships}
              properties={properties}
              onDataChanged={() => loadAll({ silent: true })}
            />
          )}
          {activeSection === 'workers' && (
            <WorkersSection
              workers={workers}
              onDataChanged={() => loadAll({ silent: true })}
            />
          )}
          {activeSection === 'complaints' && (
            <ComplaintsSection
              complaints={dashboardData?.complaints || []}
              properties={properties}
              workers={workers}
              onDataChanged={() => loadAll({ silent: true })}
            />
          )}
          {activeSection === 'tasks' && (
            <TasksSection
              tasks={dashboardData?.tasks || []}
              onOpenComplaints={() => setActiveSection('complaints')}
            />
          )}
          {activeSection === 'analytics' && (
            <AnalyticsSection dashboardData={dashboardData} />
          )}
          {activeSection === 'settings' && (
            <SettingsSection user={user} onLogout={handleLogout} />
          )}
        </>
      )}
    </ManagerLayout>
  );
}
