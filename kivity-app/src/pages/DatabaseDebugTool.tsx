import React, { useState, useEffect, useCallback } from 'react';
import { Container, Typography, Paper } from '@mui/material';
import { useAuth } from '../contexts/AuthContext';

// Function to safely get a value from an object, even if intermediate keys are undefined
const getSafe = (fn: () => any, defaultValue: any = 'N/A') => {
  try {
    const value = fn();
    return value === undefined || value === null ? defaultValue : value;
  } catch (e) {
    return defaultValue;
  }
};

const DatabaseDebugTool: React.FC = () => {
  const { user } = useAuth(); // For potential admin checks later, not for displaying user info
  const [collectionName, setCollectionName] = useState('childProfiles');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [statusSeverity, setStatusSeverity] = useState<'success' | 'error' | 'info'>('info');

  // REMOVED: Current Configuration display section
  // const firebaseConfig = {
  //   apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  //   authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  //   projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  //   storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  //   messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  //   appId: process.env.REACT_APP_FIREBASE_APP_ID
  // };

  const fetchCollection = useCallback(async (collectionPath: string, adminLoadAll = false) => {
    // ... existing code ...
  }, []);

  return (
    <Container sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ mb: 3, textAlign: 'center' }}>
        Database Debug Tool
      </Typography>

      {/* REMOVED: Current Configuration Paper section */}
      {/*
      <Paper sx={{ p: 2, mb: 3, bgcolor: 'grey.100' }}>
        <Typography variant="h6" gutterBottom>Current Configuration</Typography>
        <Typography variant="body2">User ID: {user?.uid || 'Not logged in'}</Typography>
        <Typography variant="body2">Email: {user?.email || 'N/A'}</Typography>
        <Typography variant="body2">Database Project: {firebaseConfig.projectId || 'N/A'}</Typography>
      </Paper>
      */}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Collection Browser</Typography>
        {/* ... existing code ... */}
      </Paper>
    </Container>
  );
};

export default DatabaseDebugTool; 