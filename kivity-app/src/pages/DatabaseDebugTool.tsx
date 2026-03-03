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

  // Configuration is now managed via Supabase

  const fetchCollection = useCallback(async (collectionPath: string, adminLoadAll = false) => {
    // ... existing code ...
  }, []);

  return (
    <Container sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ mb: 3, textAlign: 'center' }}>
        Database Debug Tool
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Collection Browser</Typography>
        {/* ... existing code ... */}
      </Paper>
    </Container>
  );
};

export default DatabaseDebugTool; 