import React, { useState } from 'react';
import {
  Box,
  Typography,
  Container,
  Paper,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Grid,
  Divider
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { adminRepairCoParentLinksByEmail } from '../services/adminService';
import { testFirebaseConnection } from '../config/firebase'; // For Test Firebase Connection button
// import { getAllAccessibleChildProfiles } from '../services/childProfileService'; // For Show Debug Info

export default function SystemAdmin() {
  const { user } = useAuth(); // To check if admin, though not implemented yet
  const [email1, setEmail1] = useState('');
  const [email2, setEmail2] = useState('');
  const [repairLoading, setRepairLoading] = useState(false);
  const [repairMessage, setRepairMessage] = useState<{text: string, type: 'success'|'error'|'info'} | null>(null);

  const [debugInfo, setDebugInfo] = useState<string>('');
  const [showDebug, setShowDebug] = useState(false);
  const [testConnectionLoading, setTestConnectionLoading] = useState(false);
  const [testConnectionMessage, setTestConnectionMessage] = useState<string>('');

  const handleRepairLinks = async () => {
    if (!email1 || !email2) {
      setRepairMessage({ text: 'Please enter both email addresses.', type: 'error' });
      return;
    }
    setRepairLoading(true);
    setRepairMessage(null);
    try {
      await adminRepairCoParentLinksByEmail(email1, email2);
      setRepairMessage({ text: `Successfully repaired co-parent link between ${email1} and ${email2}. They should now see all shared children.`, type: 'success' });
    } catch (error: any) {
      console.error('Error repairing co-parent links:', error);
      setRepairMessage({ text: `Failed to repair links: ${error.message}`, type: 'error' });
    } finally {
      setRepairLoading(false);
    }
  };

  const handleTestFirebaseConnection = async () => {
    setTestConnectionLoading(true);
    setTestConnectionMessage('');
    try {
      const result = await testFirebaseConnection();
      setTestConnectionMessage(`Firebase Connection: ${result.success ? 'Successful' : 'Failed'} - ${result.message}`);
    } catch (error: any) {
      setTestConnectionMessage(`Firebase Connection: Error - ${error.message}`);
    } finally {
      setTestConnectionLoading(false);
    }
  };

  const handleToggleDebugInfo = async () => {
    // This is a placeholder. In a real scenario, you might fetch and display debug data.
    if (!showDebug) {
      // const currentUser = user; // The admin user
      // if (currentUser) {
      //   const children = await getAllAccessibleChildProfiles(currentUser.uid);
      //   setDebugInfo(JSON.stringify({ currentUser, children }, null, 2));
      // }
      setDebugInfo('Debug info would be loaded and displayed here for the admin or a selected user.');
    }
    setShowDebug(!showDebug);
  };

  // Basic check if user is the designated admin
  // THIS IS NOT SECURE FOR PRODUCTION if email can be spoofed or changed easily client-side.
  // Consider implementing proper role-based access control using Firebase Custom Claims for production.
  const isAdmin = user && user.email === 'kivity@upon.co.nz';

  if (!isAdmin) {
    return (
      <Container sx={{py: 3}}>
        <Alert severity="error">Access Denied. This page is for system administrators only.</Alert>
      </Container>
    );
  }

  return (
    <Container sx={{ py: 3 }} maxWidth="lg">
      <Typography variant="h4" gutterBottom sx={{ mb: 3 }}>
        System Administration
      </Typography>

      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>Co-Parent Link Repair Tool</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Enter the email addresses of two users to repair their co-parenting link. This will ensure they share all children parented by either account.
        </Typography>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={5}>
            <TextField
              fullWidth
              label="User 1 Email"
              variant="outlined"
              value={email1}
              onChange={(e) => setEmail1(e.target.value)}
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={5}>
            <TextField
              fullWidth
              label="User 2 Email"
              variant="outlined"
              value={email2}
              onChange={(e) => setEmail2(e.target.value)}
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={2}>
            <Button
              fullWidth
              variant="contained"
              color="primary"
              onClick={handleRepairLinks}
              disabled={repairLoading}
              startIcon={repairLoading ? <CircularProgress size={20} color="inherit" /> : null}
            >
              Repair Links
            </Button>
          </Grid>
        </Grid>
        {repairMessage && (
          <Alert severity={repairMessage.type} sx={{ mt: 2 }}>{repairMessage.text}</Alert>
        )}
      </Paper>

      <Divider sx={{ my: 4 }} />

      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>Debugging & Diagnostics</Typography>
        <Grid container spacing={2} sx={{mt: 1}}>
          <Grid item xs={12} sm={6} md={3}>
            <Button fullWidth variant="outlined" onClick={handleToggleDebugInfo}>
              {showDebug ? 'Hide Debug Info' : 'Show Debug Info'}
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button fullWidth variant="outlined" onClick={handleTestFirebaseConnection} disabled={testConnectionLoading}>
              {testConnectionLoading ? <CircularProgress size={24} /> : 'Test Firebase Connection'}
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button fullWidth variant="outlined" component={RouterLink} to="/debug-database">
              Database Debugger
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Button fullWidth variant="outlined" component={RouterLink} to="/debug-database-tool">
              Direct DB Tool
            </Button>
          </Grid>
        </Grid>
        {testConnectionMessage && (
          <Alert severity={testConnectionMessage.includes('Successful') ? 'success' : 'error'} sx={{ mt: 2 }}>
            {testConnectionMessage}
          </Alert>
        )}
        {showDebug && (
          <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1, maxHeight: 300, overflow: 'auto' }}>
            <Typography variant="subtitle2" gutterBottom>Debug Output:</Typography>
            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{debugInfo}</pre>
          </Box>
        )}
      </Paper>

    </Container>
  );
} 