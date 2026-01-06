import React, { useState } from 'react';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  Alert,
  CircularProgress,
  Container
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { cleanupOrphanedChildrenAccess } from '../services/coParentService';

const AdminDebug: React.FC = () => {
  const { user, userProfile, isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [cleanupEmail, setCleanupEmail] = useState('onfunday@gmail.com');

  const handleCleanupOrphanedAccess = async () => {
    if (!cleanupEmail) {
      setError('Email is required for cleanup');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await cleanupOrphanedChildrenAccess(cleanupEmail);
      setSuccess(`Successfully cleaned up orphaned children access for ${cleanupEmail}`);
    } catch (error: any) {
      console.error('Error cleaning up orphaned access:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Admin Debug Tool
        </Typography>
        
        <Alert severity="info" sx={{ mb: 3 }}>
          This is a debug tool to check admin status and clean up orphaned children access.
        </Alert>

        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Current User Status:
          </Typography>
          <Typography>Email: {user?.email || 'Not logged in'}</Typography>
          <Typography>User ID: {user?.uid || 'N/A'}</Typography>
          <Typography>Is Admin: {isAdmin ? 'YES' : 'NO'}</Typography>
          <Typography>Profile Admin Flag: {userProfile?.isAdmin ? 'YES' : 'NO'}</Typography>
          <Typography>Profile Site Admin Flag: {userProfile?.isSiteAdmin ? 'YES' : 'NO'}</Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        
        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}

        <Box sx={{ mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            Cleanup Orphaned Children Access
          </Typography>
          
          <TextField
            fullWidth
            label="User Email to Clean Up"
            value={cleanupEmail}
            onChange={(e) => setCleanupEmail(e.target.value)}
            margin="normal"
            disabled={loading}
            helperText="Email of the user who still sees orphaned shared children"
          />
          
          <Box sx={{ mt: 2 }}>
            <Button 
              variant="contained" 
              color="warning"
              onClick={handleCleanupOrphanedAccess}
              disabled={loading || !cleanupEmail}
              startIcon={loading ? <CircularProgress size={24} /> : null}
            >
              Clean Up Access
            </Button>
          </Box>
        </Box>

        <Box sx={{ mt: 4 }}>
          <Typography variant="h6" gutterBottom>
            Debug Information:
          </Typography>
          <Typography variant="body2" component="pre" sx={{ 
            backgroundColor: 'grey.100', 
            p: 2, 
            borderRadius: 1,
            fontSize: '0.875rem',
            overflow: 'auto'
          }}>
            {JSON.stringify({
              user: {
                uid: user?.uid,
                email: user?.email,
                emailVerified: user?.emailVerified
              },
              userProfile: userProfile,
              isAdmin: isAdmin
            }, null, 2)}
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
};

export default AdminDebug;