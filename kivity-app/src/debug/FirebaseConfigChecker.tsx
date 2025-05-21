import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, Button, TextField, Alert, CircularProgress, Divider } from '@mui/material';
import { auth, db } from '../config/firebase';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { getAuth, connectAuthEmulator } from 'firebase/auth';

/**
 * Component to diagnose and fix Firebase configuration issues
 */
const FirebaseConfigChecker: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [configIssues, setConfigIssues] = useState<string[]>([]);
  const [firebaseInfo, setFirebaseInfo] = useState<any>(null);
  const [testResult, setTestResult] = useState<{success: boolean; message: string} | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [projectId, setProjectId] = useState('');
  const [appId, setAppId] = useState('');
  const [showConfig, setShowConfig] = useState(false);

  // Check Firebase configuration on component mount
  useEffect(() => {
    checkFirebaseConfig();
  }, []);

  // Check if Firebase is correctly configured
  const checkFirebaseConfig = () => {
    setLoading(true);
    const issues: string[] = [];
    let config = null;

    try {
      // Check if auth is initialized
      if (!auth) {
        issues.push('Firebase authentication is not initialized');
      } else {
        console.log('Auth initialized:', auth.app.name);
      }

      // Check if Firestore is initialized
      if (!db) {
        issues.push('Firebase Firestore is not initialized');
      } else {
        console.log('Firestore initialized:', db.app.name);
      }

      // Check if we can access the Firebase config
      try {
        const app = auth?.app;
        if (app) {
          const options = app.options;
          setFirebaseInfo({
            apiKey: options.apiKey || 'Not found',
            authDomain: options.authDomain || 'Not found',
            projectId: options.projectId || 'Not found',
            storageBucket: options.storageBucket || 'Not found',
            messagingSenderId: options.messagingSenderId || 'Not found',
            appId: options.appId || 'Not found',
          });
          
          config = options;
          
          if (!options.apiKey) issues.push('Firebase API key is missing');
          if (!options.projectId) issues.push('Firebase Project ID is missing');
          if (!options.appId) issues.push('Firebase App ID is missing');

          // Set the values for the form fields
          setApiKey(options.apiKey || '');
          setProjectId(options.projectId || '');
          setAppId(options.appId || '');
        } else {
          issues.push('Could not access Firebase app configuration');
        }
      } catch (configError) {
        console.error('Error accessing Firebase config:', configError);
        issues.push('Error accessing Firebase configuration: ' + 
          (configError instanceof Error ? configError.message : 'Unknown error'));
      }

      // Check authentication state
      const user = auth?.currentUser;
      if (!user) {
        issues.push('User is not authenticated. Please log in first.');
      } else {
        console.log('User authenticated:', user.uid, user.email);
      }

      // Check .env variables
      if (!process.env.REACT_APP_FIREBASE_API_KEY) {
        issues.push('REACT_APP_FIREBASE_API_KEY environment variable is missing');
      }
      if (!process.env.REACT_APP_FIREBASE_PROJECT_ID) {
        issues.push('REACT_APP_FIREBASE_PROJECT_ID environment variable is missing');
      }

      setConfigIssues(issues);
      
      // Set test result based on issues
      if (issues.length === 0) {
        setTestResult({
          success: true,
          message: 'Firebase configuration looks good!'
        });
      } else {
        setTestResult({
          success: false,
          message: `Found ${issues.length} configuration issues.`
        });
      }
    } catch (error) {
      console.error('Error checking Firebase config:', error);
      issues.push('Error checking Firebase configuration: ' + 
        (error instanceof Error ? error.message : 'Unknown error'));
      setConfigIssues(issues);
      setTestResult({
        success: false,
        message: 'Error checking Firebase configuration'
      });
    } finally {
      setLoading(false);
    }
  };

  // Try to use Firebase emulators as a workaround
  const useEmulators = () => {
    setLoading(true);
    try {
      const localhost = 'localhost';
      
      // Connect to Auth emulator
      connectAuthEmulator(getAuth(), `http://${localhost}:9099`);
      console.log('Connected to Auth emulator');
      
      // Connect to Firestore emulator
      connectFirestoreEmulator(getFirestore(), localhost, 8080);
      console.log('Connected to Firestore emulator');
      
      // Connect to Functions emulator
      connectFunctionsEmulator(getFunctions(), localhost, 5001);
      console.log('Connected to Functions emulator');
      
      setTestResult({
        success: true,
        message: 'Successfully connected to Firebase emulators. This is a local development mode.'
      });
    } catch (error) {
      console.error('Error connecting to emulators:', error);
      setTestResult({
        success: false,
        message: 'Failed to connect to emulators: ' + 
          (error instanceof Error ? error.message : 'Unknown error')
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography variant="h5" gutterBottom>
        Firebase Configuration Checker
      </Typography>
      
      <Typography variant="body2" paragraph color="text.secondary">
        This tool checks your Firebase configuration and helps diagnose connection issues.
      </Typography>
      
      {testResult && (
        <Alert 
          severity={testResult.success ? 'success' : 'error'} 
          sx={{ mb: 2 }}
        >
          {testResult.message}
        </Alert>
      )}
      
      {configIssues.length > 0 && (
        <Box sx={{ mb: 2 }}>
          <Typography variant="h6" color="error">
            Configuration Issues:
          </Typography>
          <ul>
            {configIssues.map((issue, index) => (
              <li key={index}>
                <Typography color="error">{issue}</Typography>
              </li>
            ))}
          </ul>
        </Box>
      )}
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3 }}>
        <Button 
          variant="contained" 
          color="primary" 
          disabled={loading}
          onClick={checkFirebaseConfig}
        >
          {loading ? <CircularProgress size={24} /> : 'Check Firebase Configuration'}
        </Button>
        
        <Button 
          variant="outlined" 
          color="secondary" 
          onClick={() => setShowConfig(!showConfig)}
        >
          {showConfig ? 'Hide Configuration' : 'Show Configuration'}
        </Button>
      </Box>
      
      {showConfig && firebaseInfo && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6">
            Current Firebase Configuration:
          </Typography>
          <Box component="pre" sx={{ p: 2, bgcolor: '#f5f5f5', borderRadius: 1, overflow: 'auto' }}>
            {JSON.stringify(firebaseInfo, null, 2)}
          </Box>
        </Box>
      )}
      
      <Divider sx={{ my: 3 }} />
      
      <Typography variant="h6" gutterBottom>
        Firebase Emulator Mode
      </Typography>
      
      <Typography variant="body2" paragraph color="text.secondary">
        If you're having trouble with the real Firebase database, you can try using local emulators.
        This will only work if you have Firebase emulators running locally.
      </Typography>
      
      <Button 
        variant="outlined" 
        color="warning" 
        disabled={loading}
        onClick={useEmulators}
      >
        {loading ? <CircularProgress size={24} /> : 'Try Using Emulators'}
      </Button>
    </Paper>
  );
};

export default FirebaseConfigChecker; 