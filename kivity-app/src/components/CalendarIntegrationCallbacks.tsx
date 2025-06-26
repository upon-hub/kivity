import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Box, Typography, CircularProgress, Alert } from '@mui/material';
import { calendarIntegrationService } from '../services/calendarIntegrationService';

export const GoogleCalendarCallback: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [message, setMessage] = useState('Connecting to Google Calendar...');

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const params = new URLSearchParams(location.search);
        const code = params.get('code');
        const error = params.get('error');

        if (error) {
          setStatus('error');
          setMessage(`Authorization failed: ${error}`);
          return;
        }

        if (!code) {
          setStatus('error');
          setMessage('No authorization code received');
          return;
        }

        const success = await calendarIntegrationService.connectGoogle(code);
        
        if (success) {
          setStatus('success');
          setMessage('Successfully connected to Google Calendar!');
          
          // Close popup window and notify parent
          if (window.opener) {
            window.opener.postMessage({ type: 'GOOGLE_AUTH_SUCCESS' }, '*');
            window.close();
          } else {
            // If not in popup, redirect to calendar integration page
            setTimeout(() => {
              navigate('/calendar-integration');
            }, 2000);
          }
        } else {
          setStatus('error');
          setMessage('Failed to connect to Google Calendar');
        }
      } catch (error) {
        setStatus('error');
        setMessage(`Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    };

    handleCallback();
  }, [location, navigate]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: 3,
        textAlign: 'center'
      }}
    >
      {status === 'processing' && (
        <>
          <CircularProgress size={60} sx={{ mb: 3 }} />
          <Typography variant="h6" gutterBottom>
            {message}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Please wait while we complete the connection...
          </Typography>
        </>
      )}

      {status === 'success' && (
        <>
          <Typography variant="h5" color="success.main" gutterBottom>
            ✅ Success!
          </Typography>
          <Typography variant="body1">
            {message}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            You can now sync your activities with Google Calendar.
            {window.opener ? ' This window will close automatically.' : ' Redirecting...'}
          </Typography>
        </>
      )}

      {status === 'error' && (
        <>
          <Alert severity="error" sx={{ mb: 3, maxWidth: 400 }}>
            {message}
          </Alert>
          <Typography variant="body2" color="text.secondary">
            Please try again or contact support if the problem persists.
          </Typography>
        </>
      )}
    </Box>
  );
};

export const MicrosoftCalendarCallback: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [message, setMessage] = useState('Connecting to Microsoft Outlook...');

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const params = new URLSearchParams(location.search);
        const code = params.get('code');
        const error = params.get('error');

        if (error) {
          setStatus('error');
          setMessage(`Authorization failed: ${error}`);
          return;
        }

        if (!code) {
          setStatus('error');
          setMessage('No authorization code received');
          return;
        }

        const success = await calendarIntegrationService.connectOutlook(code);
        
        if (success) {
          setStatus('success');
          setMessage('Successfully connected to Microsoft Outlook!');
          
          // Close popup window and notify parent
          if (window.opener) {
            window.opener.postMessage({ type: 'MICROSOFT_AUTH_SUCCESS' }, '*');
            window.close();
          } else {
            // If not in popup, redirect to calendar integration page
            setTimeout(() => {
              navigate('/calendar-integration');
            }, 2000);
          }
        } else {
          setStatus('error');
          setMessage('Failed to connect to Microsoft Outlook');
        }
      } catch (error) {
        setStatus('error');
        setMessage(`Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    };

    handleCallback();
  }, [location, navigate]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: 3,
        textAlign: 'center'
      }}
    >
      {status === 'processing' && (
        <>
          <CircularProgress size={60} sx={{ mb: 3 }} />
          <Typography variant="h6" gutterBottom>
            {message}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Please wait while we complete the connection...
          </Typography>
        </>
      )}

      {status === 'success' && (
        <>
          <Typography variant="h5" color="success.main" gutterBottom>
            ✅ Success!
          </Typography>
          <Typography variant="body1">
            {message}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            You can now sync your activities with Microsoft Outlook Calendar.
            {window.opener ? ' This window will close automatically.' : ' Redirecting...'}
          </Typography>
        </>
      )}

      {status === 'error' && (
        <>
          <Alert severity="error" sx={{ mb: 3, maxWidth: 400 }}>
            {message}
          </Alert>
          <Typography variant="body2" color="text.secondary">
            Please try again or contact support if the problem persists.
          </Typography>
        </>
      )}
    </Box>
  );
}; 