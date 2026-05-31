import React, { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Divider,
  CircularProgress,
  Alert,
  Stack,
  Chip,
  FormControlLabel,
  Switch,
  useTheme,
} from '@mui/material';
import {
  Google as GoogleIcon,
  Sync as SyncIcon,
  LinkOff as DisconnectIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';
import { supabase } from '../../config/supabase';

interface GoogleStatus {
  configured: boolean;
  connected: boolean;
  email: string | null;
  inboundEnabled: boolean;
  timezone: string;
  lastSyncAt: string | null;
}

async function authedFetch(path: string, init?: RequestInit): Promise<Response> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Please sign in again.');
  return fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      ...(init?.headers || {}),
    },
  });
}

/**
 * Google Calendar two-way sync card. Connect once; Kivity activities (yours + co-parent
 * shared) appear in a dedicated "Kivity" calendar in Google, and edits you make there flow
 * back into Kivity. Co-parent-owned events are mirrored read-only to protect the shared record.
 */
const GoogleSyncCard: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [status, setStatus] = useState<GoogleStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const labelColor = isDark ? '#9CA3AF' : '#666666';
  const headColor = isDark ? '#FFFFFF' : '#333333';

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authedFetch('/api/google/status', { method: 'GET' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Failed (${res.status})`);
      setStatus(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Google status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  // Surface the OAuth callback result (?google=connected|error) then clean the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get('google');
    if (result === 'connected') setBanner({ kind: 'success', text: 'Google Calendar connected.' });
    else if (result === 'error') setBanner({ kind: 'error', text: `Google connect failed: ${params.get('detail') || 'unknown error'}` });
    if (result) {
      params.delete('google');
      params.delete('detail');
      const qs = params.toString();
      window.history.replaceState({}, '', window.location.pathname + (qs ? `?${qs}` : ''));
    }
  }, []);

  const connect = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await authedFetch('/api/google/oauth-start', { method: 'POST' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Failed (${res.status})`);
      const { authUrl } = await res.json();
      window.location.href = authUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start Google connect');
      setBusy(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    if (!window.confirm('Disconnect Google Calendar? The "Kivity" calendar and its synced events will be removed from your Google account.')) return;
    setBusy(true);
    setError(null);
    try {
      const res = await authedFetch('/api/google/disconnect', { method: 'POST' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Failed (${res.status})`);
      await loadStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not disconnect');
    } finally {
      setBusy(false);
    }
  }, [loadStatus]);

  const toggleInbound = useCallback(
    async (enabled: boolean) => {
      setBusy(true);
      setError(null);
      try {
        const res = await authedFetch('/api/google/settings', {
          method: 'POST',
          body: JSON.stringify({ inboundEnabled: enabled }),
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Failed (${res.status})`);
        setStatus((s) => (s ? { ...s, inboundEnabled: enabled } : s));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not update setting');
      } finally {
        setBusy(false);
      }
    },
    []
  );

  // Hide the whole card if the server hasn't enabled Google sync.
  if (!loading && status && !status.configured && !status.connected) return null;

  return (
    <Paper
      sx={{
        p: 3,
        mb: 3,
        borderRadius: '16px',
        backgroundColor: isDark ? '#121212' : '#ffffff',
        boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.25)' : '0 4px 20px rgba(0,0,0,0.05)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <GoogleIcon sx={{ mr: 1, color: '#EA4335' }} />
        <Typography variant="h6" sx={{ fontWeight: 600, color: headColor }}>
          Google Calendar (two-way sync)
        </Typography>
        {status?.connected && (
          <Chip icon={<CheckIcon />} label="Connected" color="success" size="small" sx={{ ml: 1.5 }} />
        )}
      </Box>

      <Typography variant="body2" sx={{ color: labelColor, mb: 2 }}>
        Connect once and your activities sync into a dedicated <strong>Kivity</strong> calendar in
        Google (and onto your Android phone). Add or edit events there and they flow back into
        Kivity. Co-parent-shared events appear read-only — Kivity stays the source of truth.
      </Typography>

      <Divider sx={{ mb: 2, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }} />

      {banner && (
        <Alert severity={banner.kind} sx={{ mb: 2 }} onClose={() => setBanner(null)}>
          {banner.text}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
          <CircularProgress size={20} />
          <Typography variant="body2" sx={{ color: labelColor }}>
            Checking connection…
          </Typography>
        </Box>
      ) : status?.connected ? (
        <Stack spacing={2}>
          <Typography variant="body2" sx={{ color: labelColor }}>
            Last synced:{' '}
            {status.lastSyncAt ? new Date(status.lastSyncAt).toLocaleString() : 'pending first sync'} ·
            Timezone: {status.timezone}
          </Typography>
          <FormControlLabel
            control={
              <Switch
                checked={status.inboundEnabled}
                onChange={(e) => void toggleInbound(e.target.checked)}
                disabled={busy}
              />
            }
            label={
              <Typography variant="body2" sx={{ color: headColor }}>
                Bring Google edits back into Kivity (two-way). Turn off for one-way Kivity → Google.
              </Typography>
            }
          />
          <Box>
            <Button
              variant="outlined"
              color="error"
              startIcon={<DisconnectIcon />}
              onClick={() => void disconnect()}
              disabled={busy}
            >
              Disconnect
            </Button>
          </Box>
        </Stack>
      ) : (
        <Button
          variant="contained"
          startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <SyncIcon />}
          onClick={() => void connect()}
          disabled={busy}
          sx={{ backgroundColor: '#EA4335', '&:hover': { backgroundColor: '#C5221F' } }}
        >
          Connect Google Calendar
        </Button>
      )}
    </Paper>
  );
};

export default GoogleSyncCard;
