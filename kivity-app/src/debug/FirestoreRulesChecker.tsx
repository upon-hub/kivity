import React, { useState } from 'react';
import { Box, Typography, Paper, Button, TextField, Alert, CircularProgress } from '@mui/material';
import { db, auth } from '../config/firebase';
import { doc, setDoc } from 'firebase/firestore';

/**
 * This component provides a simple way to test if Firestore rules are properly working.
 * It attempts to write a test document directly to the root of the database, which can help
 * diagnose if there are permission issues with the Firestore rules.
 */
const FirestoreRulesChecker: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{success: boolean; message: string} | null>(null);
  const [testRules, setTestRules] = useState(`
service cloud.firestore {
  match /databases/{database}/documents {
    // Basic rules
    function isLoggedIn() {
      return request.auth != null;
    }

    // Match all documents - insecure but useful for debugging
    match /{document=**} {
      allow read, write: if isLoggedIn();
    }
  }
}
  `.trim());
  
  // Test direct write to root document
  const testRootWrite = async () => {
    setLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) {
        setResult({
          success: false,
          message: 'Not authenticated. Please log in first.'
        });
        setLoading(false);
        return;
      }

      // Try to write directly to a document at the root of the database
      const testData = {
        name: 'TEST_DOCUMENT',
        userId: user.uid,
        email: user.email,
        timestamp: new Date().toISOString(),
        message: 'This is a test document to check Firestore permissions.'
      };

      // Create a document in the test collection
      const testDocRef = doc(db, 'test', 'permission_test_' + Date.now().toString());
      console.log('Attempting to write test document at:', testDocRef.path);
      await setDoc(testDocRef, testData);
      
      console.log('Successfully wrote root test document');
      setResult({
        success: true,
        message: `Direct write to root successful! Document path: ${testDocRef.path}`
      });
    } catch (error) {
      console.error('Root write error:', error);
      setResult({
        success: false,
        message: `Root write failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setLoading(false);
    }
  };
  
  // Test direct write to the childProfiles collection
  const testChildProfilesWrite = async () => {
    setLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) {
        setResult({
          success: false,
          message: 'Not authenticated. Please log in first.'
        });
        setLoading(false);
        return;
      }

      // Try to write directly to the childProfiles collection
      const testData = {
        name: 'TEST_BYPASS_PERMISSIONS',
        parentId: user.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        bypassTest: true
      };

      // Use setDoc instead of addDoc to have more control
      const testDocPath = 'childProfiles/permission_test_' + Date.now().toString();
      const testDocRef = doc(db, testDocPath);
      
      console.log('Attempting direct write to childProfiles:', testDocRef.path);
      await setDoc(testDocRef, testData);
      
      console.log('Successfully wrote childProfiles test document');
      setResult({
        success: true,
        message: `Direct write to childProfiles successful! Document path: ${testDocRef.path}`
      });
    } catch (error) {
      console.error('childProfiles write error:', error);
      setResult({
        success: false,
        message: `childProfiles write failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography variant="h5" gutterBottom>
        Firestore Rules Tester
      </Typography>
      
      <Typography variant="body2" paragraph color="text.secondary">
        This tool tests if your Firebase security rules are correctly configured.
      </Typography>
      
      {result && (
        <Alert 
          severity={result.success ? 'success' : 'error'} 
          sx={{ mb: 2 }}
        >
          {result.message}
        </Alert>
      )}
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3 }}>
        <Button 
          variant="contained" 
          color="primary" 
          disabled={loading}
          onClick={testRootWrite}
        >
          {loading ? <CircularProgress size={24} /> : 'Test Root Collection Write'}
        </Button>
        
        <Button 
          variant="contained" 
          color="secondary" 
          disabled={loading}
          onClick={testChildProfilesWrite}
        >
          {loading ? <CircularProgress size={24} /> : 'Test Direct childProfiles Write'}
        </Button>
      </Box>
      
      <Typography variant="h6" gutterBottom>
        Recommended Security Rules
      </Typography>
      
      <Typography variant="body2" paragraph color="text.secondary">
        If you're having permission issues, you may need to update your Firestore security rules.
        Here's a more permissive set of rules that you can deploy:
      </Typography>
      
      <TextField
        label="Firestore Security Rules"
        multiline
        rows={12}
        value={testRules}
        onChange={(e) => setTestRules(e.target.value)}
        fullWidth
        variant="outlined"
        sx={{ mb: 2, fontFamily: 'monospace' }}
      />
      
      <Typography variant="body2" color="error" paragraph>
        Warning: These rules allow all authenticated users to read and write all documents.
        This is insecure but useful for debugging. Deploy these rules through the Firebase console.
      </Typography>
    </Paper>
  );
};

export default FirestoreRulesChecker; 