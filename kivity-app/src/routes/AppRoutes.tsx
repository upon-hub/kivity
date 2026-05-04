import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AppLayout from '../components/Layout/AppLayout';
import RequireAuth from '../components/RequireAuth';
import AdminRoute from '../components/AdminRoute';
import { Capacitor } from '@capacitor/core';

// Lazy load components
const Landing = React.lazy(() => import('../pages/Landing'));
const Login = React.lazy(() => import('../pages/Login'));
const Register = React.lazy(() => import('../pages/Register'));
const PasswordReset = React.lazy(() => import('../pages/PasswordReset'));
const AuthCallback = React.lazy(() => import('../pages/AuthCallback'));
const Dashboard = React.lazy(() => import('../pages/Dashboard'));
const Profile = React.lazy(() => import('../pages/Profile'));
const Children = React.lazy(() => import('../pages/Children'));
const Activities = React.lazy(() => import('../pages/Activities'));
const Calendar = React.lazy(() => import('../pages/Calendar'));
const FullScreenCalendar = React.lazy(() => import('../pages/FullScreenCalendar'));
const Settings = React.lazy(() => import('../pages/Settings'));
const NotificationSettings = React.lazy(() => import('../pages/NotificationSettings'));
const CalendarIntegration = React.lazy(() => import('../pages/CalendarIntegration'));
const About = React.lazy(() => import('../pages/About'));
const Terms = React.lazy(() => import('../pages/Terms'));
const Privacy = React.lazy(() => import('../pages/Privacy'));
const PremiumUpgrade = React.lazy(() => import('../pages/PremiumUpgrade'));
const PaymentHistory = React.lazy(() => import('../pages/PaymentHistory'));
const AcceptInvitation = React.lazy(() => import('../pages/AcceptInvitation'));
const CoParentManagement = React.lazy(() => import('../pages/CoParentManagement'));
const Chores = React.lazy(() => import('../pages/Chores'));
const Tasks = React.lazy(() => import('../pages/Tasks'));
const Grocery = React.lazy(() => import('../pages/Grocery'));

const AdminLayout = React.lazy(() => import('../layouts/AdminLayout'));
const AdminDashboard = React.lazy(() => import('../pages/admin/AdminDashboard'));
const UserManagement = React.lazy(() => import('../pages/admin/UserManagement'));
const PaymentManagement = React.lazy(() => import('../pages/admin/PaymentManagement'));
const SystemSettings = React.lazy(() => import('../pages/admin/SystemSettings'));
const DatabaseOps = React.lazy(() => import('../pages/admin/DatabaseOps'));
const ChildManagement = React.lazy(() => import('../pages/admin/ChildManagement'));
const Messages = React.lazy(() => import('../pages/Messages'));

const PremiumSuccess = React.lazy(() => import('../pages/PremiumSuccess'));
const Referral = React.lazy(() => import('../pages/Referral'));

// OAuth Callback Components
const GoogleCalendarCallback = React.lazy(() => import('../components/CalendarIntegrationCallbacks').then(module => ({ default: module.GoogleCalendarCallback })));
const MicrosoftCalendarCallback = React.lazy(() => import('../components/CalendarIntegrationCallbacks').then(module => ({ default: module.MicrosoftCalendarCallback })));

// Add props interface for AppRoutes to accept the debug component
interface AppRoutesProps {
  debugComponent?: React.ComponentType | null;
}

// Protected Route wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  const fallback = (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      fontSize: '1.5rem'
    }}>
      Authenticating...
    </div>
  );

  if (loading) {
    return fallback;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Public route - redirects to dashboard if already logged in
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontSize: '1.5rem' }}>
        Authenticating...
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

const AppRoutes: React.FC<AppRoutesProps> = ({ debugComponent: DebugComponent }) => {
  // Optimized loading fallback
  const fallback = (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      backgroundColor: '#f5f5f5',
      gap: '16px'
    }}>
      <div style={{
        width: '32px',
        height: '32px',
        border: '3px solid #e0e0e0',
        borderTop: '3px solid #06B6D4',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite'
      }} />
      <div style={{
        fontSize: '14px',
        color: '#666',
        fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
      }}>
        Loading...
      </div>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );

  return (
    <React.Suspense fallback={fallback}>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/"
          element={
            Capacitor.isNativePlatform()
              ? <Navigate to="/login" replace />
              : (
                <PublicRoute>
                  <Landing />
                </PublicRoute>
              )
          }
        />
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />
        <Route
          path="/password-reset"
          element={
            <PublicRoute>
              <PasswordReset />
            </PublicRoute>
          }
        />

        {/* Public Information Pages */}
        <Route path="/terms" element={<Terms />} />
        <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
        <Route path="/about" element={<About />} />

        {/* Supabase Auth Callback — must be public and unwrapped so PKCE exchange can complete */}
        <Route
          path="/auth/callback"
          element={
            <React.Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Authenticating...</div>}>
              <AuthCallback />
            </React.Suspense>
          }
        />

        {/* OAuth Callback Routes - Public */}
        <Route path="/auth/google/callback" element={<GoogleCalendarCallback />} />
        <Route path="/auth/microsoft/callback" element={<MicrosoftCalendarCallback />} />

        {/* Protected Routes with AppLayout */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Dashboard />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Profile />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/children"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Children />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/activities"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Activities />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Calendar />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar/fullscreen"
          element={
            <ProtectedRoute>
              <FullScreenCalendar />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chores"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Chores />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/tasks"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Tasks />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/grocery"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Grocery />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Settings />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/notification-settings"
          element={
            <ProtectedRoute>
              <AppLayout>
                <NotificationSettings />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar-integration"
          element={
            <ProtectedRoute>
              <AppLayout>
                <CalendarIntegration />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/premium-upgrade"
          element={
            <ProtectedRoute>
              <AppLayout>
                <PremiumUpgrade />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/premium-success"
          element={
            <ProtectedRoute>
              <AppLayout>
                <PremiumSuccess />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment-history"
          element={
            <ProtectedRoute>
              <AppLayout>
                <PaymentHistory />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/accept-invitation/:token"
          element={
            <ProtectedRoute>
              <AppLayout>
                <AcceptInvitation />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/co-parent-management"
          element={
            <ProtectedRoute>
              <AppLayout>
                <CoParentManagement />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/messages"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Messages />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/referral"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Referral />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        {/* System Admin Routes - Protected by Admin Role */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="payments" element={<PaymentManagement />} />
            <Route path="settings" element={<SystemSettings />} />
            <Route path="database" element={<DatabaseOps />} />
            <Route path="children" element={<ChildManagement />} />
          </Route>
        </Route>

        {/* Fallback for all other routes */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </React.Suspense>
  );
};

export default AppRoutes;
