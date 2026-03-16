import React, { useState } from 'react';
import { useNavigate, Link as RouterLink, useSearchParams } from 'react-router-dom';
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
  CircularProgress,
  Checkbox,
  FormControlLabel,
  Grid,
  Divider
} from '@mui/material';
import { ArrowBack as ArrowBackIcon, Apple as AppleIcon } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { useAuth } from '../contexts/AuthContext';
import { createUserProfile } from '../services/userService';
import Logo from '../components/Logo';
import { validatePasswordStrength, isValidEmail } from '../services/securityService';
import { useLanguage } from '../contexts/LanguageContext';

const Register = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register, signInWithGoogle, signInWithApple } = useAuth();
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const { t } = useLanguage();

  const oauthError = searchParams.get('error');
  const oauthErrorDesc = searchParams.get('error_description');

  const getOAuthErrorMessage = (): string => {
    if (!oauthError) return '';
    if (oauthError === 'access_denied') {
      return t('auth.error.googleDenied');
    }
    if (oauthError === 'auth_timeout') {
      return t('auth.error.timeout');
    }
    if (oauthErrorDesc) {
      return oauthErrorDesc;
    }
    return `Sign up failed (${oauthError}). Please try again.`;
  };

  const validateForm = () => {
    if (!firstName.trim()) {
      setError(t('auth.error.firstNameRequired'));
      return false;
    }
    if (!lastName.trim()) {
      setError(t('auth.error.lastNameRequired'));
      return false;
    }
    if (!email.trim()) {
      setError(t('auth.error.emailRequired'));
      return false;
    }
    if (!isValidEmail(email)) {
      setError(t('auth.error.invalidEmail'));
      return false;
    }
    if (password !== confirmPassword) {
      setError(t('auth.error.passwordMismatch'));
      return false;
    }

    // Enhanced password validation
    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.valid) {
      setError(`Password requirements: ${passwordValidation.feedback.join(', ')}`);
      return false;
    }

    if (!termsAgreed) {
      setError(t('auth.error.agreeRequired'));
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setError('');
      setLoading(true);

      // Register the user
      const userCredential = await register(email, password);

      if (userCredential?.user) {
        // Create user profile with additional data
        await createUserProfile(userCredential.user.uid, {
          firstName,
          lastName,
          email,
          createdAt: new Date().toISOString(),
        });

        setSuccess(t('auth.success.accountCreated'));
        setTimeout(() => {
          navigate('/dashboard');
        }, 1500);
      }
    } catch (err: unknown) {
      console.error('Registration error:', err);
      const errMsg = err instanceof Error ? err.message : '';
      const errCode = (err as { code?: string })?.code ?? '';
      if (errCode === 'auth/email-already-in-use') {
        setError(t('auth.error.emailInUse'));
      } else if (errCode === 'auth/weak-password') {
        setError(t('auth.error.weakPassword'));
      } else {
        setError(`${t('auth.error.createAccountFailed')}: ${errMsg || 'Unknown error'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setError('');
      setGoogleLoading(true);
      await signInWithGoogle();
      // Browser will redirect to Google OAuth — no navigate needed here.
      // On return, /auth/callback handles the redirect to /dashboard.
    } catch (err: unknown) {
      console.error('Google sign in error:', err);
      setError(t('auth.error.signInFailedGoogle'));
      setGoogleLoading(false);
    }
    // Note: setGoogleLoading(false) intentionally omitted from finally —
    // the browser navigates away, so the loading state is irrelevant.
  };

  const handleAppleSignIn = async () => {
    try {
      setError('');
      setAppleLoading(true);
      await signInWithApple();
      // Browser will redirect to Apple OAuth — no navigate needed here.
      // On return, /auth/callback handles the redirect to /dashboard.
    } catch (err: unknown) {
      console.error('Apple sign in error:', err);
      setError(t('auth.error.signInFailedApple'));
      setAppleLoading(false);
    }
    // Note: setAppleLoading(false) intentionally omitted from finally —
    // the browser navigates away, so the loading state is irrelevant.
  };

  return (
    <Container component="main" maxWidth="sm">
      <Box
        sx={{
          marginTop: 4,
          marginBottom: 4,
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
          <Box sx={{ mb: 3 }}>
            <Logo variant="large" />
          </Box>

          <Typography
            component="h1"
            variant="h4"
            color="primary.main"
            sx={{ fontWeight: 'bold', mb: 3 }}
          >
            {t('auth.joinKivity')}
          </Typography>

          {oauthError && (
            <Alert severity="error" sx={{ mb: 2, width: '100%' }}>
              {getOAuthErrorMessage()}
            </Alert>
          )}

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
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="firstName"
                  label={t('auth.firstName')}
                  name="firstName"
                  autoComplete="given-name"
                  autoFocus
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  margin="normal"
                  required
                  fullWidth
                  id="lastName"
                  label={t('auth.lastName')}
                  name="lastName"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </Grid>
            </Grid>

            <TextField
              margin="normal"
              required
              fullWidth
              id="email"
              label={t('auth.emailAddress')}
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label={t('auth.password')}
              type="password"
              id="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              helperText={t('auth.passwordMinLength')}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="confirmPassword"
              label={t('auth.confirmPassword')}
              type="password"
              id="confirmPassword"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <FormControlLabel
              control={
                <Checkbox
                  value="terms"
                  color="primary"
                  checked={termsAgreed}
                  onChange={(e) => setTermsAgreed(e.target.checked)}
                  required
                />
              }
              label={
                <Typography variant="body2" component="span">
                  {t('auth.agreeToTerms')}{' '}
                  <Link component={RouterLink} to="/terms">
                    {t('auth.termsOfService')}
                  </Link>
                  {' '}{t('auth.and')}{' '}
                  <Link component={RouterLink} to="/privacy">
                    {t('auth.privacyPolicy')}
                  </Link>
                </Typography>
              }
              required
              sx={{
                mt: 2,
                width: '100%',
                alignItems: 'flex-start',
                '& .MuiFormControlLabel-label': {
                  mt: 0.5
                }
              }}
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
              {loading ? <CircularProgress size={24} /> : t('auth.createAccount')}
            </Button>

            <Divider sx={{ my: 2 }}>
              <Typography variant="body2" color="text.secondary">
                {t('auth.or')}
              </Typography>
            </Divider>

            <Button
              fullWidth
              variant="outlined"
              sx={{
                mb: 2,
                py: 1.5,
                fontWeight: 'medium',
                fontSize: '1rem',
                borderColor: '#DB4437',
                color: '#DB4437',
                '&:hover': {
                  borderColor: '#C23321',
                  backgroundColor: 'rgba(219, 68, 55, 0.04)'
                }
              }}
              disabled={loading || googleLoading || appleLoading}
              onClick={handleGoogleSignIn}
            >
              {googleLoading ? (
                <CircularProgress size={24} />
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24" style={{ marginRight: '8px' }}>
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  {t('auth.signUpWithGoogle')}
                </>
              )}
            </Button>

            <Button
              fullWidth
              variant="outlined"
              sx={{
                mb: 2,
                py: 1.5,
                fontWeight: 'medium',
                fontSize: '1rem',
                borderColor: isDarkMode ? '#fff' : '#000',
                color: isDarkMode ? '#fff' : '#000',
                '&:hover': {
                  borderColor: isDarkMode ? '#ccc' : '#333',
                  backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.04)'
                }
              }}
              disabled={loading || googleLoading || appleLoading}
              onClick={handleAppleSignIn}
            >
              {appleLoading ? (
                <CircularProgress size={24} />
              ) : (
                <>
                  <AppleIcon sx={{ mr: 1 }} />
                  {t('auth.signUpWithApple')}
                </>
              )}
            </Button>

            <Box sx={{ textAlign: 'center', mt: 2 }}>
              <Link component={RouterLink} to="/login" variant="body2">
                {t('auth.haveAccount')}
              </Link>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default Register;
