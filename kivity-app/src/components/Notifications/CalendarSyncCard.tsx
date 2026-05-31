import React, { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Stack,
  TextField,
  IconButton,
  Tooltip,
  Divider,
  CircularProgress,
  Alert,
  Collapse,
  useTheme,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  ContentCopy as CopyIcon,
  Check as CheckIcon,
  Apple as AppleIcon,
  Google as GoogleIcon,
  Autorenew as RotateIcon,
  QrCode2 as QrIcon,
} from '@mui/icons-material';
import { QRCodeCanvas } from 'qrcode.react';
import { supabase } from '../../config/supabase';

interface CalendarLinkResponse {
  token: string;
  kind: string;
  feedUrl: string;
  webcalUrl: string;
  googleAddByUrl: string;
}

/**
 * Calendar Sync card — generates the user's private iCalendar feed URL and shows
 * one-tap subscribe actions for Apple / Google / Android. Subscribing in the device's
 * native calendar keeps activities in sync and fires reminders natively — no app to
 * install. The feed URL is a secret bearer credential, so it is shown with a rotate
 * (revoke + reissue) action.
 */
const CalendarSyncCard: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [link, setLink] = useState<CalendarLinkResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [showQr, setShowQr] = useState<boolean>(false);

  const fetchLink = useCallback(async (rotate: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setError('Please sign in again to generate your calendar link.');
        return;
      }
      const response = await fetch('/api/calendar/link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ kind: 'ics', rotate }),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        throw new Error(detail.error || `Request failed (${response.status})`);
      }
      const data: CalendarLinkResponse = await response.json();
      setLink(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load calendar link';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLink(false);
  }, [fetchLink]);

  const handleCopy = useCallback(async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.feedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy — long-press the link to copy it manually.');
    }
  }, [link]);

  const handleRotate = useCallback(() => {
    const ok = window.confirm(
      'Generate a new calendar link? Your current link will stop working and you will need to re-subscribe on each device.'
    );
    if (ok) void fetchLink(true);
  }, [fetchLink]);

  const labelColor = isDark ? '#9CA3AF' : '#666666';
  const headColor = isDark ? '#FFFFFF' : '#333333';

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
        <CalendarIcon sx={{ mr: 1, color: '#06B6D4' }} />
        <Typography variant="h6" sx={{ fontWeight: 600, color: headColor }}>
          Sync to Your Calendar (no app needed)
        </Typography>
      </Box>

      <Typography variant="body2" sx={{ color: labelColor, mb: 2 }}>
        Subscribe once and your children&apos;s activities — including everything shared by a
        co-parent — appear in Apple Calendar, Google Calendar, or your Android phone, and stay in
        sync automatically. Your phone handles the reminders. This is a private link; treat it like
        a password.
      </Typography>

      <Divider sx={{ mb: 2, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }} />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {loading && !link ? (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 2 }}>
          <CircularProgress size={20} />
          <Typography variant="body2" sx={{ color: labelColor }}>
            Preparing your calendar link…
          </Typography>
        </Box>
      ) : link ? (
        <Stack spacing={2}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <TextField
              fullWidth
              size="small"
              value={link.feedUrl}
              InputProps={{ readOnly: true }}
              sx={{ '& .MuiInputBase-input': { fontSize: '0.8rem' } }}
            />
            <Tooltip title={copied ? 'Copied!' : 'Copy link'}>
              <IconButton onClick={handleCopy} color={copied ? 'success' : 'default'}>
                {copied ? <CheckIcon /> : <CopyIcon />}
              </IconButton>
            </Tooltip>
          </Box>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Button
              variant="contained"
              startIcon={<AppleIcon />}
              href={link.webcalUrl}
              sx={{ backgroundColor: '#06B6D4', '&:hover': { backgroundColor: '#0891B2' } }}
            >
              Add to Apple Calendar
            </Button>
            <Button
              variant="outlined"
              startIcon={<GoogleIcon />}
              href={link.googleAddByUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Add to Google Calendar
            </Button>
            <Button variant="text" startIcon={<QrIcon />} onClick={() => setShowQr((v) => !v)}>
              {showQr ? 'Hide QR' : 'Show QR for phone'}
            </Button>
          </Stack>

          <Collapse in={showQr}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 1,
                py: 2,
              }}
            >
              <Box sx={{ p: 2, backgroundColor: '#ffffff', borderRadius: '12px' }}>
                <QRCodeCanvas value={link.webcalUrl} size={160} includeMargin={false} />
              </Box>
              <Typography variant="caption" sx={{ color: labelColor }}>
                Scan with your phone camera to subscribe.
              </Typography>
            </Box>
          </Collapse>

          <Box>
            <Typography variant="subtitle2" sx={{ color: headColor, mb: 0.5 }}>
              Manual setup
            </Typography>
            <Typography variant="body2" sx={{ color: labelColor }}>
              • <strong>iPhone / Mac:</strong> Settings → Calendar → Accounts → Add Account → Other →
              Add Subscribed Calendar → paste the link.<br />
              • <strong>Google Calendar:</strong> use the button above, or Other calendars → From URL
              → paste the link.<br />
              • <strong>Android:</strong> Android syncs whatever is in your Google Calendar, so add it
              to Google Calendar once and it appears on your phone.
            </Typography>
          </Box>

          <Box>
            <Button
              variant="text"
              color="warning"
              size="small"
              startIcon={<RotateIcon />}
              onClick={handleRotate}
              disabled={loading}
            >
              Reset link (if it has leaked)
            </Button>
          </Box>
        </Stack>
      ) : (
        <Button variant="contained" onClick={() => void fetchLink(false)}>
          Generate my calendar link
        </Button>
      )}
    </Paper>
  );
};

export default CalendarSyncCard;
