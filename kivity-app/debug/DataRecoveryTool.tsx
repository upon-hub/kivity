import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  TextField,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Divider,
  Alert,
  AlertTitle,
  Grid,
  Snackbar
} from '@mui/material';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, query, where, getDocs, doc, setDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';

// Previous Firebase configuration
const previousFirebaseConfig = {
  apiKey: process.env.REACT_APP_PREVIOUS_FIREBASE_API_KEY || "API_KEY_PLACEHOLDER",
  authDomain: "kivity-anz.firebaseapp.com",
  projectId: "kivity-anz",
  storageBucket: "kivity-anz.appspot.com",
  messagingSenderId: "713661393340",
  appId: "1:713661393340:web:b2bfe8a5add1a0fdd73318"
};

// Current Firebase configuration
const currentFirebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "API_KEY_PLACEHOLDER",
  authDomain: "kivity-anz.firebaseapp.com",
  projectId: "kivity-anz",
  storageBucket: "kivity-anz.firebasestorage.app",
  messagingSenderId: "757038939292",
  appId: "1:757038939292:web:bb8e5c9af72bb61ffd4159"
};

// Initialize both Firebase instances
const previousApp = initializeApp(previousFirebaseConfig, "previous");
const previousDb = getFirestore(previousApp);
const previousAuth = getAuth(previousApp);

const currentApp = initializeApp(currentFirebaseConfig, "current");
const currentDb = getFirestore(currentApp);
const currentAuth = getAuth(currentApp);

const DataRecoveryTool: React.FC = () => {
  const { user } = useAuth(); // Current user from AuthContext
  const [loading, setLoading] = useState(false);
  const [previousChildren, setPreviousChildren] = useState<any[]>([]);
  const [currentChildren, setCurrentChildren] = useState<any[]>([]);
  const [selectedChildren, setSelectedChildren] = useState<Record<string, boolean>>({});
  const [recoveryStatus, setRecoveryStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [manualUserId, setManualUserId] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' as 'info' | 'success' | 'error' });

  // Check for children in the previous project
  const checkPreviousProject = async (userId: string) => {
    setLoading(true);
    setStatusMessage('Checking previous Firebase project for child profiles...');
    
    try {
      // Query the childProfiles collection in the previous project
      const q = query(
        collection(previousDb, 'childProfiles'),
        where('parentId', '==', userId)
      );
      
      const querySnapshot = await getDocs(q);
      
      const children: any[] = [];
      querySnapshot.forEach((doc) => {
        children.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      setPreviousChildren(children);
      
      // Initialize selected state for all children
      const selected: Record<string, boolean> = {};
      children.forEach(child => {
        selected[child.id] = true;
      });
      setSelectedChildren(selected);
      
      setStatusMessage(`Found ${children.length} child profiles in the previous project.`);
    } catch (error) {
      console.error('Error checking previous project:', error);
      setStatusMessage('Error checking previous project: ' + 
        (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  // Check for children in the current project
  const checkCurrentProject = async (userId: string) => {
    setLoading(true);
    setStatusMessage('Checking current Firebase project for child profiles...');
    
    try {
      // Query the childProfiles collection in the current project
      const q = query(
        collection(currentDb, 'childProfiles'),
        where('parentId', '==', userId)
      );
      
      const querySnapshot = await getDocs(q);
      
      const children: any[] = [];
      querySnapshot.forEach((doc) => {
        children.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      setCurrentChildren(children);
      setStatusMessage(`Found ${children.length} child profiles in the current project.`);
    } catch (error) {
      console.error('Error checking current project:', error);
      setStatusMessage('Error checking current project: ' + 
        (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  // Recover selected children from the previous project
  const recoverChildren = async (userId: string) => {
    setLoading(true);
    setStatusMessage('Starting recovery process...');
    
    try {
      const childrenToRecover = previousChildren.filter(child => selectedChildren[child.id]);
      
      setStatusMessage(`Recovering ${childrenToRecover.length} child profiles...`);
      
      // If no children are selected, show a message and exit
      if (childrenToRecover.length === 0) {
        setSnackbar({
          open: true,
          message: 'No child profiles selected for recovery',
          severity: 'info'
        });
        setLoading(false);
        return;
      }
      
      // Process each selected child
      for (const child of childrenToRecover) {
        setStatusMessage(`Recovering child: ${child.name}...`);
        
        // Create a reference to the child's document in the current project
        const childRef = doc(currentDb, 'childProfiles', child.id);
        
        // Make sure the parentId is set to the current user's ID
        const childData = {
          ...child,
          parentId: userId,
          updatedAt: new Date().toISOString()
        };
        
        // Save to the current project
        await setDoc(childRef, childData);
      }
      
      setRecoveryStatus('success');
      setStatusMessage(`Successfully recovered ${childrenToRecover.length} child profiles.`);
      
      setSnackbar({
        open: true,
        message: `Successfully recovered ${childrenToRecover.length} child profiles.`,
        severity: 'success'
      });
      
      // Refresh the current children list
      await checkCurrentProject(userId);
    } catch (error) {
      console.error('Error recovering children:', error);
      setRecoveryStatus('error');
      setStatusMessage('Error recovering children: ' + 
        (error instanceof Error ? error.message : 'Unknown error'));
      
      setSnackbar({
        open: true,
        message: 'Error recovering child profiles: ' + 
          (error instanceof Error ? error.message : 'Unknown error'),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle checkbox selection for a child
  const handleChildSelection = (childId: string) => {
    setSelectedChildren(prev => ({
      ...prev,
      [childId]: !prev[childId]
    }));
  };

  // Handle running the check with manually entered user ID
  const handleManualCheck = () => {
    if (!manualUserId.trim()) {
      setSnackbar({
        open: true,
        message: 'Please enter a user ID',
        severity: 'error'
      });
      return;
    }
    
    checkPreviousProject(manualUserId);
    checkCurrentProject(manualUserId);
  };

  useEffect(() => {
    if (user) {
      checkPreviousProject(user.uid);
      checkCurrentProject(user.uid);
    }
  }, [user]);

  return (
    <Box sx={{ p: 3, maxWidth: '1000px', margin: '0 auto' }}>
      <Typography variant="h4" gutterBottom>Child Profile Recovery Tool</Typography>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          User Information
        </Typography>
        
        {user ? (
          <Box>
            <Typography>Currently logged in as: {user.email}</Typography>
            <Typography>User ID: {user.uid}</Typography>
            <Button 
              variant="contained" 
              onClick={() => {
                checkPreviousProject(user.uid);
                checkCurrentProject(user.uid);
              }}
              sx={{ mt: 1 }}
              disabled={loading}
            >
              Refresh Data
            </Button>
          </Box>
        ) : (
          <Box>
            <Typography color="error">
              You are not currently logged in. Please enter a user ID manually:
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
              <TextField
                label="User ID"
                variant="outlined"
                value={manualUserId}
                onChange={(e) => setManualUserId(e.target.value)}
                size="small"
                sx={{ mr: 2 }}
              />
              <Button 
                variant="contained" 
                onClick={handleManualCheck}
                disabled={loading || !manualUserId.trim()}
              >
                Check Projects
              </Button>
            </Box>
          </Box>
        )}
      </Paper>
      
      {loading && (
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <CircularProgress size={20} sx={{ mr: 1 }} />
          <Typography>{statusMessage}</Typography>
        </Box>
      )}
      
      {!loading && statusMessage && (
        <Typography sx={{ mb: 2 }}>{statusMessage}</Typography>
      )}
      
      <Grid container spacing={3}>
        {/* Previous Project Children */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Previous Project Children ({previousChildren.length})
            </Typography>
            
            {previousChildren.length === 0 ? (
              <Typography color="text.secondary">
                No child profiles found in the previous project.
              </Typography>
            ) : (
              <Box>
                <List dense>
                  {previousChildren.map((child) => (
                    <React.Fragment key={child.id}>
                      <ListItem 
                        button
                        onClick={() => handleChildSelection(child.id)}
                      >
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              <input
                                type="checkbox"
                                checked={!!selectedChildren[child.id]}
                                onChange={() => handleChildSelection(child.id)}
                                style={{ marginRight: '8px' }}
                              />
                              <Typography sx={{ fontWeight: 'bold' }}>
                                {child.name} {child.age && `(${child.age})`}
                              </Typography>
                            </Box>
                          }
                          secondary={
                            <Box>
                              <Typography variant="body2">
                                ID: {child.id}
                              </Typography>
                              <Typography variant="body2">
                                Parent ID: {child.parentId}
                              </Typography>
                              <Typography variant="body2">
                                Created: {new Date(child.createdAt).toLocaleString()}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItem>
                      <Divider />
                    </React.Fragment>
                  ))}
                </List>
                
                <Button
                  variant="contained"
                  color="primary"
                  onClick={() => user && recoverChildren(user.uid)}
                  disabled={loading || !user || previousChildren.length === 0}
                  sx={{ mt: 2 }}
                >
                  Recover Selected Children
                </Button>
              </Box>
            )}
          </Paper>
        </Grid>
        
        {/* Current Project Children */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Current Project Children ({currentChildren.length})
            </Typography>
            
            {currentChildren.length === 0 ? (
              <Typography color="text.secondary">
                No child profiles found in the current project.
              </Typography>
            ) : (
              <List dense>
                {currentChildren.map((child) => (
                  <React.Fragment key={child.id}>
                    <ListItem>
                      <ListItemText
                        primary={
                          <Typography sx={{ fontWeight: 'bold' }}>
                            {child.name} {child.age && `(${child.age})`}
                          </Typography>
                        }
                        secondary={
                          <Box>
                            <Typography variant="body2">
                              ID: {child.id}
                            </Typography>
                            <Typography variant="body2">
                              Parent ID: {child.parentId}
                            </Typography>
                            <Typography variant="body2">
                              Created: {new Date(child.createdAt).toLocaleString()}
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                    <Divider />
                  </React.Fragment>
                ))}
              </List>
            )}
          </Paper>
        </Grid>
      </Grid>
      
      {/* Recovery Status */}
      {recoveryStatus !== 'idle' && (
        <Alert
          severity={recoveryStatus === 'success' ? 'success' : 'error'}
          sx={{ mt: 3 }}
        >
          <AlertTitle>{recoveryStatus === 'success' ? 'Success' : 'Error'}</AlertTitle>
          {statusMessage}
        </Alert>
      )}
      
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
      />
    </Box>
  );
};

export default DataRecoveryTool; 