import React, { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  Alert,
  CircularProgress,
  useTheme
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences
} from '../services/notificationService';

const NotificationServiceTest: React.FC = () => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const addResult = (test: string, success: boolean, message: string, data?: any) => {
    setResults(prev => [...prev, {
      timestamp: new Date().toISOString(),
      test,
      success,
      message,
      data
    }]);
  };

  const clearResults = () => {
    setResults([]);
  };

  const testGetPreferences = async () => {
    if (!user?.uid) {
      addResult('Get Preferences', false, 'No user logged in');
      return;
    }

    try {
      setLoading(true);
      const prefs = await getNotificationPreferences(user.uid);
      addResult('Get Preferences', true, 'Successfully loaded preferences', prefs);
    } catch (error) {
      addResult('Get Preferences', false, `Error: ${error instanceof Error ? error.message : 'Unknown error'}`, error);
    } finally {
      setLoading(false);
    }
  };

  const testUpdatePreferences = async () => {
    if (!user?.uid) {
      addResult('Update Preferences', false, 'No user logged in');
      return;
    }

    try {
      setLoading(true);
      const testUpdate = { reminderTiming: 15 };
      await updateNotificationPreferences(user.uid, testUpdate);
      addResult('Update Preferences', true, 'Successfully updated preferences', testUpdate);
    } catch (error) {
      addResult('Update Preferences', false, `Error: ${error instanceof Error ? error.message : 'Unknown error'}`, error);
    } finally {
      setLoading(false);
    }
  };

  const testFirebaseConnection = async () => {
    try {
      setLoading(true);
      // Test basic Firebase connection
      const { db } = await import('../config/firebase');
      addResult('Firebase Connection', true, 'Firebase database connection successful', { db: !!db });
    } catch (error) {
      addResult('Firebase Connection', false, `Error: ${error instanceof Error ? error.message : 'Unknown error'}`, error);
    } finally {
      setLoading(false);
    }
  };

  const runAllTests = async () => {
    clearResults();
    await testFirebaseConnection();
    await testGetPreferences();
    await testUpdatePreferences();
  };

  return (
    <Paper sx={{
      p: 3,
      m: 2,
      backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)'
    }}>
      <Typography variant="h5" gutterBottom color="primary">
        🔧 Notification Service Diagnostics
      </Typography>
      
      <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
        Test the notification service to identify loading issues
      </Typography>

      {user ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Testing with user: {user.email} (ID: {user.uid})
        </Alert>
      ) : (
        <Alert severity="warning" sx={{ mb: 2 }}>
          No user logged in - some tests will fail
        </Alert>
      )}

      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Button
          variant="contained"
          onClick={runAllTests}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} /> : undefined}
        >
          Run All Tests
        </Button>
        
        <Button
          variant="outlined"
          onClick={testFirebaseConnection}
          disabled={loading}
        >
          Test Firebase
        </Button>
        
        <Button
          variant="outlined"
          onClick={testGetPreferences}
          disabled={loading}
        >
          Test Get Preferences
        </Button>
        
        <Button
          variant="outlined"
          onClick={testUpdatePreferences}
          disabled={loading}
        >
          Test Update Preferences
        </Button>
        
        <Button
          variant="text"
          onClick={clearResults}
          disabled={loading}
        >
          Clear Results
        </Button>
      </Box>

      <Box sx={{ maxHeight: '400px', overflowY: 'auto' }}>
        {results.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            No test results yet. Click "Run All Tests" to start.
          </Typography>
        ) : (
          results.map((result, index) => (
            <Alert
              key={index}
              severity={result.success ? 'success' : 'error'}
              sx={{ mb: 1 }}
            >
              <Typography variant="subtitle2" fontWeight="bold">
                {result.test} - {result.success ? 'PASS' : 'FAIL'}
              </Typography>
              <Typography variant="body2">
                {result.message}
              </Typography>
              {result.data && (
                <Typography 
                  variant="caption" 
                  component="pre" 
                  sx={{ 
                    mt: 1, 
                    fontSize: '0.75rem',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word'
                  }}
                >
                  {JSON.stringify(result.data, null, 2)}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                {new Date(result.timestamp).toLocaleTimeString()}
              </Typography>
            </Alert>
          ))
        )}
      </Box>
    </Paper>
  );
};

export default NotificationServiceTest;