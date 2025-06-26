import React, { useEffect } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import './App.css';
import AppRoutes from './routes/AppRoutes';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider, useThemeContext } from './contexts/ThemeContext';
import { getTheme } from './theme/theme';
import DatabaseChecker from './debug/DatabaseChecker';
import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import PasswordReset from './pages/PasswordReset';
import AppLayout from './components/Layout/AppLayout';
import Dashboard from './pages/Dashboard';
import RequireAuth from './components/RequireAuth';
import CoParentInvitations from './components/CoParent/CoParentInvitations';
import { registerServiceWorker } from './services/offlineService';

// Theme-aware app content
const ThemedApp: React.FC = () => {
  const { darkMode } = useThemeContext();
  const currentTheme = getTheme(darkMode ? 'dark' : 'light');

  // Initialize service worker for PWA functionality
  useEffect(() => {
    registerServiceWorker().catch(console.error);
  }, []);

  return (
    <MuiThemeProvider theme={currentTheme}>
      <CssBaseline />
      <Router>
        <AuthProvider>
          <AppRoutes debugComponent={DatabaseChecker} />
        </AuthProvider>
      </Router>
    </MuiThemeProvider>
  );
};

function App() {
  return (
    <ThemeProvider>
      <ThemedApp />
    </ThemeProvider>
  );
}

export default App; 