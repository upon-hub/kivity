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
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, query, where, getDocs, doc, setDoc, getDoc } from 'firebase/firestore';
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

// Collection name constants
const CHILD_PROFILES_COLLECTION = 'childProfiles';

const DataRecoveryTool: React.FC = () => {
  const { user } = useAuth(); // Current user from AuthContext
  const [loading, setLoading] = useState(false);
  const [previousChildren, setPreviousChildren] = useState<any[]>([]);
  const [currentChildren, setCurrentChildren] = useState<any[]>([]);
  const [selectedChildren, setSelectedChildren] = useState<Record<string, boolean>>({});
  const [recoveryStatus, setRecoveryStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [manualUserId, setManualUserId] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' as 'info' | 'success' | 'error' | 'warning' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Authenticate with project-specific credentials
  const authenticateWithProjects = async () => {
    if (!email || !password) {
      setSnackbar({
        open: true,
        message: 'Please provide email and password',
        severity: 'error'
      });
      return false;
    }

    setLoading(true);
    setStatusMessage('Authenticating with Firebase projects...');

    try {
      // Authenticate with previous project
      await signInWithEmailAndPassword(previousAuth, email, password);
      console.log('Authenticated with previous project');

      // Authenticate with current project
      await signInWithEmailAndPassword(currentAuth, email, password);
      console.log('Authenticated with current project');

      setIsAuthenticated(true);
      setSnackbar({
        open: true,
        message: 'Successfully authenticated with both Firebase projects',
        severity: 'success'
      });
      return true;
    } catch (error) {
      console.error('Authentication error:', error);
      setSnackbar({
        open: true,
        message: 'Authentication failed: ' + (error instanceof Error ? error.message : 'Unknown error'),
        severity: 'error'
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Function to directly get all child profiles
  const getAllChildProfiles = async (db: any, userId: string) => {
    console.log(`Attempting to get all children for user: ${userId}`);
    
    try {
      // First try getting by parentId
      const parentQuery = query(
        collection(db, CHILD_PROFILES_COLLECTION),
        where('parentId', '==', userId)
      );
      
      const querySnapshot = await getDocs(parentQuery);
      console.log(`Query returned ${querySnapshot.docs.length} results`);
      
      if (querySnapshot.empty) {
        console.log('No children found by parentId, trying to list all children (admin-only)');
        
        // Try to get all children (will only work if user has admin permissions)
        try {
          const allChildrenQuery = query(collection(db, CHILD_PROFILES_COLLECTION));
          const allSnapshot = await getDocs(allChildrenQuery);
          console.log(`Found ${allSnapshot.docs.length} total children in collection`);
          
          // Filter locally for parentId
          const filtered = allSnapshot.docs
            .filter(doc => doc.data().parentId === userId)
            .map(doc => ({
              id: doc.id,
              ...doc.data()
            }));
          
          console.log(`After filtering, found ${filtered.length} children belonging to user ${userId}`);
          return filtered;
        } catch (listError) {
          console.log('Failed to list all children:', listError);
          return [];
        }
      }
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error('Error getting children:', error);
      return [];
    }
  };

  // Check for children in the previous project
  const checkPreviousProject = async (userId: string) => {
    setLoading(true);
    setStatusMessage('Checking previous Firebase project for child profiles...');
    
    try {
      const children = await getAllChildProfiles(previousDb, userId);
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
      const children = await getAllChildProfiles(currentDb, userId);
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
        const childRef = doc(currentDb, CHILD_PROFILES_COLLECTION, child.id);
        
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
    if (user && isAuthenticated) {
      checkPreviousProject(user.uid);
      checkCurrentProject(user.uid);
    }
  }, [user, isAuthenticated]);

  return (
    <Box sx={{ p: 3, maxWidth: '1000px', margin: '0 auto' }}>
      <Typography variant="h4" gutterBottom>Child Profile Recovery Tool</Typography>
      
      {/* Authentication Form */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Firebase Authentication
        </Typography>
        <Typography variant="body2" paragraph>
          To access data across projects, you need to authenticate with your Firebase credentials:
        </Typography>
        
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: '400px' }}>
          <TextField
            label="Email"
            variant="outlined"
            fullWidth
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            size="small"
          />
          <TextField
            label="Password"
            type="password"
            variant="outlined"
            fullWidth
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            size="small"
          />
          <Button 
            variant="contained" 
            onClick={authenticateWithProjects}
            disabled={loading || !email || !password}
          >
            Authenticate
          </Button>
        </Box>
        
        {isAuthenticated && (
          <Alert severity="success" sx={{ mt: 2 }}>
            You're authenticated with both Firebase projects
          </Alert>
        )}
      </Paper>
      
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
                if (isAuthenticated) {
                  checkPreviousProject(user.uid);
                  checkCurrentProject(user.uid);
                } else {
                  setSnackbar({
                    open: true,
                    message: 'Please authenticate first',
                    severity: 'warning'
                  });
                }
              }}
              sx={{ mt: 1 }}
              disabled={loading || !isAuthenticated}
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
                disabled={loading || !manualUserId.trim() || !isAuthenticated}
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
                  disabled={loading || !user || previousChildren.length === 0 || !isAuthenticated}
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