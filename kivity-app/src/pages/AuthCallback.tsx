import React, { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Box, CircularProgress, Typography } from '@mui/material';

const AuthCallback: React.FC = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Set a timeout: if no auth after 10 seconds, redirect to login with error
    timeoutRef.current = setTimeout(() => {
      if (!user) {
        navigate('/login?error=auth_timeout', { replace: true });
      }
    }, 10000);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (loading) return;

    if (user) {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      // Navigate to dashboard on successful auth
      navigate('/dashboard', { replace: true });
    } else {
      // Auth finished loading but no user — error occurred
      const errCode = searchParams.get('error');
      const errDesc = searchParams.get('error_description');
      if (errCode || errDesc) {
        const params = new URLSearchParams();
        if (errCode) params.set('error', errCode);
        if (errDesc) params.set('error_description', errDesc);
        navigate(`/login?${params.toString()}`, { replace: true });
      }
      // If no explicit error in URL, wait for the timeout above
    }
  }, [user, loading, navigate, searchParams]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        gap: 2,
      }}
    >
      <CircularProgress sx={{ color: '#06B6D4' }} />
      <Typography variant="body1" color="text.secondary">
        Completing sign in...
      </Typography>
    </Box>
  );
};

export default AuthCallback;
