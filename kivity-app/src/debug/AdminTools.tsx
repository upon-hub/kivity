import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Paper, 
  TextField,
  Container,
  Alert,
  Snackbar,
  CircularProgress
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { db, doc, updateDoc } from '../config/firebase';

/**
 * Development-only component for admin functions
 * DO NOT USE IN PRODUCTION
 */
const AdminTools: React.FC = () => {
  const { user, userProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState('');
  const [message, setMessage] = useState({ text: '', type: 'info' as 'info' | 'success' | 'error' });
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  
  useEffect(() => {
    if (user) {
      setUserId(user.uid);
    }
  }, [user]);
  
  const handleTogglePremium = async () => {
    if (!userId) {
      setMessage({ text: 'Please enter a user ID', type: 'error' });
      setSnackbarOpen(true);
      return;
    }
    
    try {
      setLoading(true);
      
      const userRef = doc(db, 'users', userId);
      
      // Toggle premium status
      const newPremiumStatus = !(userProfile?.isPremium);
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1); // Set to 1 year from now
      
      await updateDoc(userRef, {
        isPremium: newPremiumStatus,
        premiumExpiryDate: expiryDate.toISOString(),
        updatedAt: new Date().toISOString()
      });
      
      setMessage({ 
        text: `Premium status set to ${newPremiumStatus ? 'active' : 'inactive'} for user ${userId}`, 
        type: 'success' 
      });
      setSnackbarOpen(true);
      
      // Force page reload to reflect changes
      setTimeout(() => {
        window.location.reload();
      }, 1500);
      
    } catch (error: any) {
      console.error('Error toggling premium status:', error);
      setMessage({ 
        text: `Error: ${error.message || 'Failed to update premium status'}`, 
        type: 'error' 
      });
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };
  
  const handleCloseSnackbar = () => {
    setSnackbarOpen(false);
  };
  
  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Paper elevation={3} sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom color="error">
          Admin Tools (Development Only)
        </Typography>
        
        <Alert severity="warning" sx={{ mb: 3 }}>
          These tools are for development purposes only. 
          They should not be included in a production build.
        </Alert>
        
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" gutterBottom>
            Premium Status Management
          </Typography>
          
          <Box sx={{ mb: 2 }}>
            <TextField
              label="User ID"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              fullWidth
              margin="normal"
              helperText="Enter your user ID or another user's ID"
            />
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Button
              variant="contained"
              color={userProfile?.isPremium ? "error" : "primary"}
              onClick={handleTogglePremium}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} /> : 
                userProfile?.isPremium ? "Disable Premium" : "Enable Premium"}
            </Button>
            
            <Typography>
              Current status: 
              <Box component="span" sx={{ 
                ml: 1,
                fontWeight: 'bold',
                color: userProfile?.isPremium ? 'success.main' : 'text.secondary'
              }}>
                {userProfile?.isPremium ? 'Premium' : 'Free'}
              </Box>
            </Typography>
          </Box>
        </Box>
      </Paper>
      
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={message.type} 
          sx={{ width: '100%' }}
        >
          {message.text}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default AdminTools; 