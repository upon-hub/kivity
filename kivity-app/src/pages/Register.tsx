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
  IconButton,
  CircularProgress
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { auth } from '../config/firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { mockAuth } from '../config/mockAuth';

// Test account credentials - MUST match Login.tsx
const TEST_EMAIL = 'test@kivityapp.com';
const TEST_PASSWORD = 'Test123456!';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [testAccountCreated, setTestAccountCreated] = useState(false);
  const navigate = useNavigate();
  const { register } = useAuth();

  // Create test account on component mount
  useEffect(() => {
    const createTestAccount = async () => {
      try {
        console.log('Attempting to create test account...');
        // Use mock auth directly
        await mockAuth.createUserWithEmailAndPassword(TEST_EMAIL, TEST_PASSWORD);
        console.log('Test account created successfully');
        setSuccess(`Test account created successfully: ${TEST_EMAIL}`);
        setTestAccountCreated(true);
      } catch (error: any) {
        // If account already exists, that's fine
        if (error.code === 'auth/email-already-in-use') {
          console.log('Test account already exists');
        } else {
          console.error('Error creating test account:', error.code, error.message);
          setError(`Could not create test account: ${error.message}`);
        }
      }
    };

    createTestAccount();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }

    try {
      setError('');
      setLoading(true);
      await register(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      console.error('Registration error:', err.code, err.message);
      if (err?.code === 'auth/email-already-in-use') {
        setError('This email is already in use. Try logging in instead.');
      } else if (err?.code === 'auth/weak-password') {
        setError('Password should be at least 6 characters.');
      } else {
        setError(`Failed to create account: ${err.message}`);
      }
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
            Create Account
          </Typography>
          
          {error && (
            <Alert severity="error" sx={{ mt: 2, width: '100%', mb: 2 }}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mt: 2, width: '100%', mb: 2 }}>
              {success}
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
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="confirmPassword"
              label="Confirm Password"
              type="password"
              id="confirmPassword"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              color="primary"
              sx={{ 
                mt: 3, 
                mb: 2,
                py: 1.5,
                fontWeight: 'medium',
                fontSize: '1rem'
              }}
              disabled={loading}
            >
              Sign Up
            </Button>
            <Box sx={{ textAlign: 'center' }}>
              <Link component={RouterLink} to="/login" variant="body2">
                Already have an account? Sign In
              </Link>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default Register; 