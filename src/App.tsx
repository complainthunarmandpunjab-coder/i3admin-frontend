import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { CRMLayout } from './components/layout/CRMLayout';
import { useAppStore } from './store/useStore';

// Auth
import { Login } from './pages/Auth/Login';
import { ResetPassword } from './pages/Auth/ResetPassword';
import { QrMobileAuth } from './pages/Auth/QrMobileAuth';

// Staff Pages
import { StaffDashboard } from './pages/staff/StaffDashboard';
import { StaffLeads } from './pages/staff/StaffLeads';
import { StaffMyClients } from './pages/staff/StaffMyClients';
import { StaffApplications } from './pages/staff/StaffApplications';
import { StaffAgents } from './pages/staff/StaffAgents';
import { StaffDocuments } from './pages/staff/StaffDocuments';
import { StaffMessages } from './pages/staff/StaffMessages';
import { StaffReports } from './pages/staff/StaffReports';
import { StaffFees } from './pages/staff/StaffFees';
import { StaffProfile } from './pages/staff/StaffProfile';
import { StaffSettings } from './pages/staff/StaffSettings';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminGoogleFormLeads } from './pages/admin/AdminGoogleFormLeads';
import { AdminLeads } from './pages/admin/AdminLeads';
import { AdminStudents } from './pages/admin/AdminStudents';
import { AdminConsents } from './pages/admin/AdminConsents';
import { AdminApplications } from './pages/admin/AdminApplications';
import { AdminUniversities } from './pages/admin/AdminUniversities';
import { AdminAccounts } from './pages/admin/AdminAccounts';
import { AdminStaffTeam } from './pages/admin/AdminStaffTeam';
import { AdminDocuments } from './pages/admin/AdminDocuments';
import { AdminMessages } from './pages/admin/AdminMessages';
import { AdminReports } from './pages/admin/AdminReports';
import { AdminProfile } from './pages/admin/AdminProfile';
import { AdminSettings } from './pages/admin/AdminSettings';
import { AdminOperations } from './pages/admin/AdminOperations';

// Common Pages
import { NotificationsPage } from './pages/common/NotificationsPage';

// Processor Pages
import { ProcessorDashboard } from './pages/processor/ProcessorDashboard';

// Role Guard Component
const RoleGuard: React.FC<{ allowedRoles: string[]; children: React.ReactNode }> = ({
  allowedRoles,
  children
}) => {
  const { currentUser, role } = useAppStore();

  if (!currentUser || !role) {
    return <Navigate to="/login" replace />;
  }

  const normalizedRole = role.toLowerCase();
  const isAllowed = allowedRoles.map(r => r.toLowerCase()).includes(normalizedRole) ||
    (normalizedRole === 'super_admin' && allowedRoles.includes('admin')) ||
    (normalizedRole === 'accountant' && allowedRoles.includes('admin')) ||
    (normalizedRole === 'manager' && allowedRoles.includes('admin')) ||
    (normalizedRole === 'receptionist' && allowedRoles.includes('admin')) ||
    (normalizedRole === 'sub-admin' && allowedRoles.includes('admin'));

  if (!isAllowed) {
    // Redirect based on role
    if (normalizedRole === 'receptionist') return <Navigate to="/admin/reception" replace />;
    if (normalizedRole === 'super_admin' || normalizedRole === 'admin' || normalizedRole === 'accountant' || normalizedRole === 'manager') return <Navigate to="/admin" replace />;
    if (normalizedRole === 'processor') return <Navigate to="/processor" replace />;
    return <Navigate to="/staff" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  const { currentUser, role } = useAppStore();

  return (
    <Router>
      <Routes>
        {/* Default Redirect */}
        <Route
          path="/"
          element={
            currentUser ? (
              <Navigate to={(role === 'super_admin' || role === 'admin' || role === 'accountant' || role === 'manager') ? '/admin' : role === 'processor' ? '/processor' : '/staff'} replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Login & Auth Pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/qr-auth" element={<QrMobileAuth />} />

        {/* STAFF & AGENT ROUTES */}
        <Route
          path="/staff"
          element={
            <RoleGuard allowedRoles={['staff', 'agent']}>
              <CRMLayout />
            </RoleGuard>
          }
        >
          <Route index element={<StaffDashboard />} />
          <Route path="leads" element={<StaffLeads />} />
          <Route path="clients" element={<StaffMyClients />} />
          <Route path="fees" element={<StaffFees />} />
          <Route path="consents" element={<AdminConsents />} />
          <Route path="applications" element={<StaffApplications />} />
          <Route path="agents" element={<StaffAgents />} />
          <Route path="reception" element={<AdminOperations section="reception" />} />
          <Route path="equipment" element={<AdminOperations section="equipment" />} />
          <Route path="tasks" element={<AdminOperations section="tasks" />} />
          <Route path="documents" element={<StaffDocuments />} />
          <Route path="messages" element={<StaffMessages />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="reports" element={<StaffReports />} />
          <Route path="profile" element={<StaffProfile />} />
          <Route path="settings" element={<StaffSettings />} />
        </Route>

        {/* ADMIN ROUTES */}
        <Route
          path="/admin"
          element={
            <RoleGuard allowedRoles={['admin']}>
              <CRMLayout />
            </RoleGuard>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="google-forms" element={<AdminGoogleFormLeads />} />
          <Route path="leads" element={<AdminLeads />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="consents" element={<AdminConsents />} />
          <Route path="applications" element={<AdminApplications />} />
          <Route path="universities" element={<AdminUniversities />} />
          <Route path="accounts" element={<AdminAccounts />} />
          <Route path="reception" element={<AdminOperations section="reception" />} />
          <Route path="equipment" element={<AdminOperations section="equipment" />} />
          <Route path="tasks" element={<AdminOperations section="tasks" />} />
          <Route path="operations" element={<Navigate to="/admin/reception" replace />} />
          <Route path="team" element={<AdminStaffTeam />} />
          <Route path="documents" element={<AdminDocuments />} />
          <Route path="messages" element={<AdminMessages />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="profile" element={<AdminProfile />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* PROCESSOR ROUTES */}
        <Route
          path="/processor"
          element={
            <RoleGuard allowedRoles={['processor']}>
              <CRMLayout />
            </RoleGuard>
          }
        >
          <Route index element={<ProcessorDashboard />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="consents" element={<AdminConsents />} />
          <Route path="applications" element={<AdminApplications />} />
          <Route path="universities" element={<AdminUniversities />} />
          <Route path="reception" element={<AdminOperations section="reception" />} />
          <Route path="equipment" element={<AdminOperations section="equipment" />} />
          <Route path="tasks" element={<AdminOperations section="tasks" />} />
          <Route path="messages" element={<AdminMessages />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<AdminProfile />} />
        </Route>

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default App;
