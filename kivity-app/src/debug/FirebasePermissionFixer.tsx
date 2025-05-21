import React, { useState } from 'react';
import { Box, Button, Typography, Alert, CircularProgress, Paper, TextField } from '@mui/material';
import { collection, addDoc, getDocs, query, where, deleteDoc, doc } from 'firebase/firestore';
import { db, auth } from '../config/firebase';

/**
 * This component provides diagnostic tools to fix Firebase Firestore permissions.
 * It allows direct testing of database operations to identify and resolve permission issues.
 */
const FirebasePermissionFixer: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{success: boolean; message: string} | null>(null);
  const [testId, setTestId] = useState<string | null>(null);

  // Check current auth state
  const checkAuth = () => {
    setLoading(true);
    try {
      const user = auth.currentUser;
      console.log('Current auth state:', {
        isLoggedIn: !!user,
        uid: user?.uid,
        email: user?.email,
        emailVerified: user?.emailVerified,
        isAnonymous: user?.isAnonymous,
      });

      if (user) {
        // Force token refresh
        user.getIdToken(true)
          .then(token => {
            console.log('Fresh token obtained:', token.substring(0, 10) + '...');
            setResult({
              success: true,
              message: `Authenticated as ${user.email} (UID: ${user.uid}). Token refreshed.`
            });
          })
          .catch(error => {
            console.error('Error refreshing token:', error);
            setResult({
              success: false,
              message: `Auth error: ${error.message}`
            });
          })
          .finally(() => setLoading(false));
      } else {
        setResult({
          success: false,
          message: 'Not authenticated. Please log in first.'
        });
        setLoading(false);
      }
    } catch (error) {
      console.error('Auth check error:', error);
      setResult({
        success: false,
        message: `Auth check error: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
      setLoading(false);
    }
  };

  // Test direct write to the childProfiles collection
  const testDirectWrite = async () => {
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

      // Create a test document with minimal data
      const testData = {
        name: 'TEST_CHILD_PERMISSION_CHECK',
        parentId: user.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Try to write directly to Firestore
      console.log('Attempting direct write to childProfiles with:', testData);
      const docRef = await addDoc(collection(db, 'childProfiles'), testData);
      console.log('Successfully wrote test document with ID:', docRef.id);
      
      setTestId(docRef.id);
      setResult({
        success: true,
        message: `Direct write successful! Document ID: ${docRef.id}`
      });
    } catch (error) {
      console.error('Direct write error:', error);
      setResult({
        success: false,
        message: `Direct write failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setLoading(false);
    }
  };

  // Clean up test document
  const cleanupTestDocument = async () => {
    if (!testId) {
      setResult({
        success: false,
        message: 'No test document to clean up'
      });
      return;
    }

    setLoading(true);
    try {
      await deleteDoc(doc(db, 'childProfiles', testId));
      console.log('Successfully deleted test document:', testId);
      setResult({
        success: true,
        message: `Test document deleted: ${testId}`
      });
      setTestId(null);
    } catch (error) {
      console.error('Cleanup error:', error);
      setResult({
        success: false,
        message: `Cleanup failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setLoading(false);
    }
  };

  // Read existing documents
  const checkExistingDocuments = async () => {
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

      // Query for documents created by the current user
      const q = query(collection(db, 'childProfiles'), where('parentId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      
      const docs = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      console.log('Found documents:', docs);
      setResult({
        success: true,
        message: `Found ${docs.length} documents. Details in console.`
      });
    } catch (error) {
      console.error('Document check error:', error);
      setResult({
        success: false,
        message: `Document check failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 3, maxWidth: 600, mx: 'auto', mt: 3 }}>
      <Typography variant="h5" gutterBottom>
        Firebase Permission Fixer
      </Typography>
      
      <Typography variant="body2" paragraph color="text.secondary">
        This tool helps diagnose and fix Firebase permission issues with the childProfiles collection.
      </Typography>
      
      {result && (
        <Alert 
          severity={result.success ? 'success' : 'error'} 
          sx={{ mb: 2 }}
        >
          {result.message}
        </Alert>
      )}
      
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Button 
          variant="outlined" 
          color="primary" 
          disabled={loading}
          onClick={checkAuth}
        >
          {loading ? <CircularProgress size={24} /> : 'Check Authentication'}
        </Button>
        
        <Button 
          variant="contained" 
          color="primary" 
          disabled={loading}
          onClick={testDirectWrite}
        >
          {loading ? <CircularProgress size={24} /> : 'Test Direct Write'}
        </Button>
        
        <Button 
          variant="outlined" 
          color="info" 
          disabled={loading}
          onClick={checkExistingDocuments}
        >
          {loading ? <CircularProgress size={24} /> : 'Check Existing Documents'}
        </Button>
        
        {testId && (
          <Button 
            variant="outlined" 
            color="error" 
            disabled={loading}
            onClick={cleanupTestDocument}
          >
            {loading ? <CircularProgress size={24} /> : 'Clean Up Test Document'}
          </Button>
        )}
      </Box>
    </Paper>
  );
};

export default FirebasePermissionFixer; 