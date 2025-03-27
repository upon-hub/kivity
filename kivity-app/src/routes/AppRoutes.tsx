import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.tsx';
import AppLayout from '../components/Layout/AppLayout.tsx';

// Lazy load components
const Landing = React.lazy(() => import('../pages/Landing.tsx'));
const Login = React.lazy(() => import('../pages/Login.tsx'));
const Register = React.lazy(() => import('../pages/Register.tsx'));
const Dashboard = React.lazy(() => import('../pages/Dashboard.tsx'));
const Profile = React.lazy(() => import('../pages/Profile.tsx'));
const Children = React.lazy(() => import('../pages/Children.tsx'));
const Activities = React.lazy(() => import('../pages/Activities.tsx'));
const Calendar = React.lazy(() => import('../pages/Calendar.tsx'));
const Settings = React.lazy(() => import('../pages/Settings.tsx'));
const About = React.lazy(() => import('../pages/About.tsx'));

// Protected Route wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  
  if (!currentUser) {
    return <Navigate to="/" />;
  }

  return <AppLayout>{children}</AppLayout>;
};

const AppRoutes = () => {
  const { currentUser } = useAuth();

  return (
    <React.Suspense fallback={<div>Loading...</div>}>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* Redirect to dashboard if logged in */}
        <Route 
          path="/home" 
          element={currentUser ? <Navigate to="/dashboard" /> : <Navigate to="/" />} 
        />
        
        {/* Protected routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/children"
          element={
            <ProtectedRoute>
              <Children />
            </ProtectedRoute>
          }
        />
        <Route
          path="/activities"
          element={
            <ProtectedRoute>
              <Activities />
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <Calendar />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/about"
          element={
            <ProtectedRoute>
              <About />
            </ProtectedRoute>
          }
        />
        
        {/* Catch all - redirect to landing or dashboard */}
        <Route path="*" element={currentUser ? <Navigate to="/dashboard" /> : <Navigate to="/" />} />
      </Routes>
    </React.Suspense>
  );
};

export default AppRoutes; 