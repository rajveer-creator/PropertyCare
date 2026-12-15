import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { WorkerCompletedSection } from '../components/worker/WorkerCompletedSection';
import { WorkerLayout } from '../components/worker/WorkerLayout';
import { WorkerOverviewSection } from '../components/worker/WorkerOverviewSection';
import { WorkerProfileSection } from '../components/worker/WorkerProfileSection';
import { WorkerTaskDetailsSection } from '../components/worker/WorkerTaskDetailsSection';
import { WorkerTasksSection } from '../components/worker/WorkerTasksSection';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../utils/api';

/**
 * Repair Staff Dashboard orchestrating My Work, Today's Jobs, Completed Work, and My Profile.
 */
export function WorkerDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('overview');
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const [dashboardData, setDashboardData] = useState(null);
  const [tasks, setTasks] = useState([]);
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
      const [dashRes, tasksRes] = await Promise.all([
        apiRequest('/api/v1/worker/dashboard'),
        apiRequest('/api/v1/worker/tasks'),
      ]);
      setDashboardData(dashRes);
      setTasks(tasksRes.tasks || []);
    } catch (err) {
      setError(err.message || 'Could not load your work queue.');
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

  const openTaskDetail = (taskId) => {
    setSelectedTaskId(taskId);
    setActiveSection('tasks');
  };

  const handleSelectSection = (section) => {
    setSelectedTaskId(null);
    setActiveSection(section);
  };

  return (
    <WorkerLayout
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
      user={user}
      onLogout={handleLogout}
      onRefresh={() => loadAll({ silent: true })}
      isRefreshing={refreshing}
    >
      {error && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[45vh] items-center justify-center">
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-electric-500 border-t-transparent" />
            Loading your jobs...
          </div>
        </div>
      ) : (
        <>
          {activeSection === 'overview' && (
            <WorkerOverviewSection
              dashboardData={dashboardData}
              onSelectTask={openTaskDetail}
              onNavigateSection={handleSelectSection}
            />
          )}

          {activeSection === 'tasks' &&
            (selectedTaskId ? (
              <WorkerTaskDetailsSection
                taskId={selectedTaskId}
                onBack={() => setSelectedTaskId(null)}
                onTaskUpdated={() => loadAll({ silent: true })}
              />
            ) : (
              <WorkerTasksSection
                tasks={tasks}
                onSelectTask={openTaskDetail}
              />
            ))}

          {activeSection === 'completed' && (
            <WorkerCompletedSection
              tasks={tasks}
              onSelectTask={openTaskDetail}
            />
          )}

          {activeSection === 'profile' && (
            <WorkerProfileSection
              user={user}
              summary={dashboardData?.summary}
              onLogout={handleLogout}
            />
          )}
        </>
      )}
    </WorkerLayout>
  );
}
