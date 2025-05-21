import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Divider,
  TextField,
  Alert,
  Grid,
  Snackbar
} from '@mui/material';

import { useAuth } from '../contexts/AuthContext';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  getDoc,
  doc,
  getFirestore
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Collection names
const COLLECTIONS = ['childProfiles', 'activities', 'users'];

const DatabaseDebugTool: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [selectedCollection, setSelectedCollection] = useState('childProfiles');
  const [documents, setDocuments] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [directQuery, setDirectQuery] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' as 'info' | 'success' | 'error' });

  // Function to fetch documents from a collection
  const fetchCollection = async (collectionName: string) => {
    setLoading(true);
    setError(null);
    setStatusMessage(`Fetching documents from ${collectionName} collection...`);
    
    try {
      console.log(`Starting fetch for collection: ${collectionName}`);
      
      // Create query based on collection type
      let q;
      
      if (collectionName === 'childProfiles' && user) {
        console.log(`Querying childProfiles where parentId == ${user.uid}`);
        q = query(collection(db, collectionName), where('parentId', '==', user.uid));
      } else if (collectionName === 'activities' && user) {
        console.log(`Querying activities where parentId == ${user.uid}`);
        q = query(collection(db, collectionName), where('parentId', '==', user.uid));
      } else if (collectionName === 'users' && user) {
        console.log(`Querying user document with ID: ${user.uid}`);
        // For users, get the specific user document
        const userDoc = await getDoc(doc(db, collectionName, user.uid));
        if (userDoc.exists()) {
          setDocuments([{
            id: userDoc.id,
            ...userDoc.data()
          }]);
          setStatusMessage(`Found your user document`);
          setLoading(false);
          return;
        } else {
          setError(`User document not found for ID: ${user.uid}`);
          setDocuments([]);
          setLoading(false);
          return;
        }
      } else {
        console.log(`Creating general query for ${collectionName}`);
        q = query(collection(db, collectionName));
      }
      
      // Execute the query
      console.log('Executing query...');
      const querySnapshot = await getDocs(q);
      console.log(`Query returned ${querySnapshot.docs.length} documents`);
      
      // Process results
      const fetchedDocs = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setDocuments(fetchedDocs);
      setStatusMessage(`Found ${fetchedDocs.length} documents in ${collectionName}`);
      
    } catch (err) {
      console.error('Error fetching collection:', err);
      setError(`Error fetching collection: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  // Function to try loading all documents from the collection
  const loadAllDocuments = async () => {
    setLoading(true);
    setError(null);
    setStatusMessage(`Attempting to load ALL documents from ${selectedCollection} (admin only)...`);
    
    try {
      const allDocsQuery = query(collection(db, selectedCollection));
      const querySnapshot = await getDocs(allDocsQuery);
      
      const fetchedDocs = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setDocuments(fetchedDocs);
      setStatusMessage(`Found ${fetchedDocs.length} documents in ${selectedCollection} (all documents)`);
    } catch (err) {
      console.error('Error loading all documents:', err);
      setError(`Error loading all documents: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // Function to try a direct query on a document by ID
  const fetchDocumentById = async () => {
    if (!directQuery.trim()) {
      setSnackbar({
        open: true,
        message: 'Please enter a document ID',
        severity: 'error'
      });
      return;
    }
    
    setLoading(true);
    setError(null);
    setStatusMessage(`Fetching document with ID: ${directQuery} from ${selectedCollection}...`);
    
    try {
      const docRef = doc(db, selectedCollection, directQuery);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        setDocuments([{
          id: docSnap.id,
          ...docSnap.data()
        }]);
        setStatusMessage(`Found document with ID: ${directQuery}`);
      } else {
        setError(`Document not found with ID: ${directQuery}`);
        setDocuments([]);
      }
    } catch (err) {
      console.error('Error fetching document by ID:', err);
      setError(`Error fetching document: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  // Function to run when the user selects a collection
  const handleCollectionChange = (collectionName: string) => {
    setSelectedCollection(collectionName);
    fetchCollection(collectionName);
  };

  // Initial load
  useEffect(() => {
    if (user) {
      fetchCollection('childProfiles');
    }
  }, [user]);

  return (
    <Box sx={{ p: 3, maxWidth: '1000px', margin: '0 auto' }}>
      <Typography variant="h4" gutterBottom>Database Debug Tool</Typography>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Current Configuration</Typography>
        
        {user ? (
          <Box>
            <Typography>User ID: {user.uid}</Typography>
            <Typography>Email: {user.email}</Typography>
            <Typography>Database Project: kivity-anz</Typography>
          </Box>
        ) : (
          <Typography color="error">Not logged in</Typography>
        )}
      </Paper>
      
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Collection Browser</Typography>
            
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              {COLLECTIONS.map((col) => (
                <Button
                  key={col}
                  variant={selectedCollection === col ? 'contained' : 'outlined'}
                  onClick={() => handleCollectionChange(col)}
                  size="small"
                >
                  {col}
                </Button>
              ))}
            </Box>
            
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <Button 
                variant="outlined" 
                color="primary"
                onClick={() => fetchCollection(selectedCollection)}
                disabled={loading || !user}
              >
                Refresh Data
              </Button>
              
              <Button 
                variant="outlined" 
                color="warning"
                onClick={loadAllDocuments}
                disabled={loading}
              >
                Load All Documents (Admin)
              </Button>
            </Box>
            
            <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center' }}>
              <TextField 
                label="Document ID" 
                size="small"
                value={directQuery}
                onChange={(e) => setDirectQuery(e.target.value)}
                sx={{ flexGrow: 1 }}
              />
              <Button
                variant="contained"
                onClick={fetchDocumentById}
                disabled={loading || !directQuery.trim()}
              >
                Fetch By ID
              </Button>
            </Box>
          </Paper>
        </Grid>
      </Grid>
      
      {loading && (
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <CircularProgress size={20} sx={{ mr: 1 }} />
          <Typography>{statusMessage}</Typography>
        </Box>
      )}
      
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      {!loading && !error && statusMessage && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {statusMessage}
        </Alert>
      )}
      
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" gutterBottom>
          {selectedCollection} ({documents.length} documents)
        </Typography>
        
        {documents.length === 0 ? (
          <Typography color="text.secondary">
            No documents found in this collection.
          </Typography>
        ) : (
          <List>
            {documents.map((doc) => (
              <React.Fragment key={doc.id}>
                <ListItem>
                  <ListItemText
                    primary={
                      <Typography sx={{ fontWeight: 'bold' }}>
                        ID: {doc.id} {doc.name && `- ${doc.name}`}
                      </Typography>
                    }
                    secondary={
                      <Box component="pre" sx={{ 
                        mt: 1, 
                        p: 1, 
                        backgroundColor: '#f5f5f5', 
                        borderRadius: 1,
                        overflow: 'auto',
                        maxHeight: '200px',
                        fontSize: '0.75rem'
                      }}>
                        {JSON.stringify(doc, null, 2)}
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
      
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert 
          severity={snackbar.severity} 
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default DatabaseDebugTool; 