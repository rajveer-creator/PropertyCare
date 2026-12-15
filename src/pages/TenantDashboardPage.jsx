import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { ComplaintDetailsSection } from '../components/tenant/ComplaintDetailsSection';
import { MyComplaintsSection } from '../components/tenant/MyComplaintsSection';
import { SubmitComplaintSection } from '../components/tenant/SubmitComplaintSection';
import { TenantFeedbackSection } from '../components/tenant/TenantFeedbackSection';
import { TenantLayout } from '../components/tenant/TenantLayout';
import { TenantOverviewSection } from '../components/tenant/TenantOverviewSection';
import { TenantProfileSection } from '../components/tenant/TenantProfileSection';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../utils/api';

/**
 * Resident Portal orchestrating My Home, Request a Repair, My Requests, Updates, and My Profile.
 */
export function TenantDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('overview');
  const [selectedComplaintId, setSelectedComplaintId] = useState(null);
  const [preselectedPropertyId, setPreselectedPropertyId] = useState('');

  const [dashboardData, setDashboardData] = useState(null);
  const [complaints, setComplaints] = useState([]);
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
      const [dashRes, complaintsRes] = await Promise.all([
        apiRequest('/api/v1/tenant/dashboard'),
        apiRequest('/api/v1/complaints'),
      ]);
      setDashboardData(dashRes);
      setComplaints(complaintsRes.complaints || []);
    } catch (err) {
      setError(err.message || 'Could not load your resident portal.');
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

  const openComplaintDetail = (id) => {
    setSelectedComplaintId(id);
    setActiveSection('complaints');
  };

  const handleSelectSection = (section) => {
    setSelectedComplaintId(null);
    setActiveSection(section);
  };

  const handleReportForProperty = (propertyId) => {
    setPreselectedPropertyId(propertyId);
    setSelectedComplaintId(null);
    setActiveSection('submit');
  };

  const properties = dashboardData?.properties || [];

  return (
    <TenantLayout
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
            Loading your home...
          </div>
        </div>
      ) : (
        <>
          {activeSection === 'overview' && (
            <TenantOverviewSection
              dashboardData={dashboardData}
              onNavigateSection={handleSelectSection}
              onSelectComplaint={openComplaintDetail}
            />
          )}

          {activeSection === 'submit' && (
            <SubmitComplaintSection
              properties={properties}
              initialPropertyId={preselectedPropertyId}
              onCreated={async (newId) => {
                await loadAll({ silent: true });
                openComplaintDetail(newId);
              }}
            />
          )}

          {activeSection === 'complaints' &&
            (selectedComplaintId ? (
              <ComplaintDetailsSection
                complaintId={selectedComplaintId}
                onBack={() => setSelectedComplaintId(null)}
                onFeedbackSubmitted={() => loadAll({ silent: true })}
              />
            ) : (
              <MyComplaintsSection
                complaints={complaints}
                onSelectComplaint={openComplaintDetail}
                onNewComplaint={() => handleSelectSection('submit')}
              />
            ))}

          {activeSection === 'feedback' && (
            <TenantFeedbackSection
              complaints={complaints}
              onSelectComplaint={openComplaintDetail}
            />
          )}

          {activeSection === 'profile' && (
            <TenantProfileSection
              user={user}
              properties={properties}
              onReportIssue={handleReportForProperty}
              onLogout={handleLogout}
            />
          )}
        </>
      )}
    </TenantLayout>
  );
}
