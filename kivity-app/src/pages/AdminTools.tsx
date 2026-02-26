import React from 'react';
import {
  Container,
  Typography,
  Box,
  Divider,
  Paper,
  Alert,
  Button
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const AdminTools: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          You must be logged in to access this page.
        </Alert>
        <Box sx={{ mt: 2 }}>
          <Button variant="contained" onClick={() => navigate('/login')}>
            Go to Login
          </Button>
        </Box>
      </Container>
    );
  }

  if (!isAdmin) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">
          You do not have permission to access this page.
        </Alert>
        <Box sx={{ mt: 2 }}>
          <Button variant="contained" onClick={() => navigate('/')}>
            Go to Home
          </Button>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Administrator Tools
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          This page contains special tools for application administrators. Use these tools with caution,
          as they can directly modify database entries without normal validation checks.
        </Typography>
        <Alert severity="warning" sx={{ mb: 3 }}>
          These tools bypass normal security rules and can potentially break data relationships if used incorrectly.
          Only use them when needed for troubleshooting or fixing database issues.
        </Alert>
      </Paper>

      <Typography variant="h5" gutterBottom sx={{ mb: 2 }}>
        Co-Parent Management Tools
      </Typography>

      <Typography color="textSecondary" sx={{ mb: 2 }}>
        (Co-Parent management tools are currently under migration and unavailable.)
      </Typography>
      <Box sx={{ mt: 4, mb: 2 }}>
        <Button variant="contained" onClick={() => navigate('/')}>
          Return to Dashboard
        </Button>
      </Box>
    </Container>
  );
};

export default AdminTools; 