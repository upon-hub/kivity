import React, { useState, useEffect } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Container,
  Box,
  Typography,
  TextField,
  Button,
  Link,
  Paper,
  Alert,
  Divider,
  IconButton,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  CircularProgress
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { auth } from '../config/firebase';
import mockAuth from '../mocks/AuthMock';

// Test account credentials
const TEST_EMAIL = 'test@kivityapp.com';
const TEST_PASSWORD = 'Test123456!';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState(`Test account available:\nEmail: ${TEST_EMAIL}\nPassword: ${TEST_PASSWORD}`);
  const [loading, setLoading] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const navigate = useNavigate();
  const { login, resetPassword } = useAuth();

  // Attempt to create the test account when component mounts
  useEffect(() => {
    // Check if test account exists in localStorage
    console.log('Login component mounted - checking for test user account');
    
    try {
      // Ensure the test user exists
      mockAuth.addTestUser(TEST_EMAIL, TEST_PASSWORD);
      setInfo(`Test account is ready!\nEmail: ${TEST_EMAIL}\nPassword: ${TEST_PASSWORD}\nUse the "Login as Test User" button to login directly.`);
    } catch (error) {
      console.error('Error setting up test account:', error);
      setError('There was an issue setting up the test account.');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError('');
      setLoading(true);
      console.log('Logging in with credentials:', email);
      
      // Try login through AuthContext
      await login(email, password);
      console.log('Login successful');
      navigate('/dashboard');
    } catch (err: any) {
      console.error('Login error details:', err);
      if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/invalid-email' || err?.code === 'auth/wrong-password') {
        setError('Invalid email or password. Please try again.');
      } else if (err?.code === 'auth/user-not-found') {
        setError('No account found with this email. Please register first.');
      } else if (err?.code === 'auth/too-many-requests') {
        setError('Too many failed login attempts. Please try again later or reset your password.');
      } else {
        setError(`Login failed: ${err.message || 'Unknown error'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    try {
      setResetMessage('');
      setLoading(true);
      await resetPassword(resetEmail);
      setResetMessage('Password reset simulation successful! In a real app, you would receive an email.');
    } catch (err: any) {
      console.error('Reset error:', err);
      setResetMessage('Failed to simulate password reset.');
    } finally {
      setLoading(false);
    }
  };

  const openResetDialog = () => {
    setResetDialogOpen(true);
    setResetEmail(email); // Pre-fill with the email from login form
    setResetMessage('');
  };

  const fillTestCredentials = () => {
    setEmail(TEST_EMAIL);
    setPassword(TEST_PASSWORD);
  };

  const handleDirectLogin = async () => {
    try {
      setError('');
      setLoading(true);
      console.log('Attempting direct login with test account');
      
      // Use direct mock auth login
      await mockAuth.signInWithEmailAndPassword(auth, TEST_EMAIL, TEST_PASSWORD)
        .then((result) => {
          console.log('Direct login successful with test account');
          // Dispatch auth change event to update UI
          window.dispatchEvent(new Event('kivity-auth-change'));
          navigate('/dashboard');
        });
    } catch (err: any) {
      console.error('Direct login error:', err);
      setError(`Direct login failed: ${err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Box sx={{ alignSelf: 'flex-start', mb: 2 }}>
          <IconButton 
            component={RouterLink} 
            to="/" 
            color="primary"
            aria-label="back to home"
          >
            <ArrowBackIcon />
          </IconButton>
        </Box>
        
        <Paper
          elevation={3}
          sx={{
            padding: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            borderRadius: 2,
          }}
        >
          <Typography 
            component="h1" 
            variant="h4" 
            color="primary.main" 
            sx={{ fontWeight: 'bold', mb: 3 }}
          >
            Sign in to Kivity
          </Typography>
          
          {error && (
            <Alert severity="error" sx={{ mt: 2, width: '100%', mb: 2 }}>
              {error}
            </Alert>
          )}

          {info && (
            <Alert severity="info" sx={{ mt: 2, width: '100%', mb: 2 }}>
              <Typography variant="body2" whiteSpace="pre-line">
                {info}
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                <Button 
                  size="small" 
                  variant="outlined" 
                  onClick={fillTestCredentials}
                >
                  Fill Test Credentials
                </Button>
                <Button 
                  size="small" 
                  variant="contained" 
                  onClick={handleDirectLogin}
                  color="primary"
                >
                  Login as Test User
                </Button>
              </Box>
            </Alert>
          )}
          
          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1, width: '100%' }}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="email"
              label="Email Address"
              name="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password"
              type="password"
              id="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ 
                mt: 3, 
                mb: 2,
                py: 1.5,
                fontWeight: 'medium',
                fontSize: '1rem'
              }}
              disabled={loading}
            >
              Sign In
            </Button>
            <Box sx={{ textAlign: 'center', display: 'flex', justifyContent: 'space-between' }}>
              <Link component={RouterLink} to="/register" variant="body2">
                {"Don't have an account? Sign Up"}
              </Link>
              <Link onClick={openResetDialog} variant="body2" style={{ cursor: 'pointer' }}>
                Forgot password?
              </Link>
            </Box>
          </Box>
        </Paper>
      </Box>

      {/* Password Reset Dialog */}
      <Dialog open={resetDialogOpen} onClose={() => setResetDialogOpen(false)}>
        <DialogTitle>Reset Password</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Enter your email address and we'll send you a link to reset your password.
          </DialogContentText>
          <TextField
            autoFocus
            margin="dense"
            id="reset-email"
            label="Email Address"
            type="email"
            fullWidth
            variant="outlined"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
          />
          {resetMessage && (
            <Alert severity={resetMessage.includes('successful') ? "success" : "error"} sx={{ mt: 2 }}>
              {resetMessage}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResetDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleResetPassword} disabled={loading || !resetEmail}>
            Send Reset Link
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Login; 