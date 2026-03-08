import React, { useState } from 'react';
import {
    Box,
    Typography,
    Paper,
    Grid,
    Chip,
    Alert,
    Button,
    Divider,
    Table,
    TableBody,
    TableCell,
    TableRow,
    TextField,
    Stack,
} from '@mui/material';
import {
    CheckCircle as OkIcon,
    Error as MissingIcon,
} from '@mui/icons-material';
import { supabase } from '../../config/supabase';

// Env vars available at build time only — read-only display.
const env = {
    supabaseUrl: process.env.REACT_APP_SUPABASE_URL,
    supabaseAnon: process.env.REACT_APP_SUPABASE_ANON_KEY,
    paypalClientId: process.env.REACT_APP_PAYPAL_CLIENT_ID,
    adminEmails: process.env.REACT_APP_ADMIN_EMAILS,
};

const mask = (val: string | undefined, show = 8) =>
    val ? `${val.slice(0, show)}${'•'.repeat(Math.max(0, val.length - show))}` : '';

const ConfigRow: React.FC<{ label: string; value?: string; masked?: boolean }> = ({
    label, value, masked,
}) => (
    <TableRow>
        <TableCell sx={{ fontWeight: 500, width: '40%' }}>{label}</TableCell>
        <TableCell>
            {value ? (
                <Stack direction="row" alignItems="center" spacing={1}>
                    <OkIcon color="success" fontSize="small" />
                    <Typography variant="body2" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                        {masked ? mask(value) : value}
                    </Typography>
                </Stack>
            ) : (
                <Stack direction="row" alignItems="center" spacing={1}>
                    <MissingIcon color="error" fontSize="small" />
                    <Typography variant="body2" color="text.secondary">Not configured</Typography>
                </Stack>
            )}
        </TableCell>
    </TableRow>
);

const SystemSettings: React.FC = () => {
    const [smtpTestEmail, setSmtpTestEmail] = useState('');
    const [testResult, setTestResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [testing, setTesting] = useState(false);

    const handleTestEmail = async () => {
        if (!smtpTestEmail) return;
        setTesting(true);
        setTestResult(null);
        try {
            // Supabase Auth OTP/magic-link uses the configured SMTP — sending a password reset
            // is a lightweight way to verify SMTP is working without a custom Cloud Function.
            const { error } = await supabase.auth.resetPasswordForEmail(smtpTestEmail, {
                redirectTo: `${window.location.origin}/reset-password`,
            });
            if (error) throw error;
            setTestResult({ type: 'success', text: `Test email sent to ${smtpTestEmail}. Check inbox.` });
        } catch (err: any) {
            setTestResult({ type: 'error', text: err?.message || 'Failed to send test email.' });
        } finally {
            setTesting(false);
        }
    };

    return (
        <Box sx={{ maxWidth: 900 }}>
            <Typography variant="h5" gutterBottom>
                System Configuration
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Read-only view of active environment variables. To change any value, update the
                corresponding environment variable in Vercel → Project Settings → Environment Variables,
                then redeploy.
            </Typography>

            {/* Supabase */}
            <Paper sx={{ mb: 3 }}>
                <Box sx={{ px: 3, pt: 2, pb: 1 }}>
                    <Typography variant="h6">Supabase (Database &amp; Auth)</Typography>
                    <Typography variant="caption" color="text.secondary">
                        Configure SMTP for auth emails: Supabase dashboard → Project Settings → Auth → SMTP Settings
                    </Typography>
                </Box>
                <Divider />
                <Table size="small">
                    <TableBody>
                        <ConfigRow label="Supabase URL" value={env.supabaseUrl} />
                        <ConfigRow label="Anon (Publishable) Key" value={env.supabaseAnon} masked />
                    </TableBody>
                </Table>
            </Paper>

            {/* Email / SMTP test */}
            <Paper sx={{ mb: 3 }}>
                <Box sx={{ px: 3, pt: 2, pb: 1 }}>
                    <Typography variant="h6">Email / SMTP</Typography>
                    <Typography variant="caption" color="text.secondary">
                        SMTP is configured in Supabase Auth settings, not here. Use the test below to
                        verify auth email delivery is working.
                    </Typography>
                </Box>
                <Divider />
                <Box sx={{ p: 3 }}>
                    {testResult && (
                        <Alert severity={testResult.type} sx={{ mb: 2 }} onClose={() => setTestResult(null)}>
                            {testResult.text}
                        </Alert>
                    )}
                    <Grid container spacing={2} alignItems="center">
                        <Grid item xs={12} sm={8}>
                            <TextField
                                fullWidth
                                size="small"
                                label="Send test email to"
                                type="email"
                                value={smtpTestEmail}
                                onChange={e => setSmtpTestEmail(e.target.value)}
                                placeholder="admin@example.com"
                            />
                        </Grid>
                        <Grid item xs={12} sm={4}>
                            <Button
                                variant="outlined"
                                onClick={handleTestEmail}
                                disabled={!smtpTestEmail || testing}
                                fullWidth
                            >
                                {testing ? 'Sending…' : 'Send Test Email'}
                            </Button>
                        </Grid>
                    </Grid>
                </Box>
            </Paper>

            {/* Payment */}
            <Paper sx={{ mb: 3 }}>
                <Box sx={{ px: 3, pt: 2, pb: 1 }}>
                    <Typography variant="h6">Payment — PayPal</Typography>
                </Box>
                <Divider />
                <Table size="small">
                    <TableBody>
                        <ConfigRow label="PayPal Client ID" value={env.paypalClientId} masked />
                    </TableBody>
                </Table>
            </Paper>

            {/* Access control */}
            <Paper sx={{ mb: 3 }}>
                <Box sx={{ px: 3, pt: 2, pb: 1 }}>
                    <Typography variant="h6">Admin Access Control</Typography>
                    <Typography variant="caption" color="text.secondary">
                        Admin portal access requires <code>role = ADMIN</code> in the Supabase User table.
                        The env var below controls the &quot;Admin&quot; nav link visibility only — it does
                        not grant portal access.
                    </Typography>
                </Box>
                <Divider />
                <Table size="small">
                    <TableBody>
                        <ConfigRow label="REACT_APP_ADMIN_EMAILS (nav link)" value={env.adminEmails} />
                        <TableRow>
                            <TableCell sx={{ fontWeight: 500 }}>Route guard</TableCell>
                            <TableCell>
                                <Chip label="role = ADMIN in Supabase User table" color="success" size="small" />
                            </TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{ fontWeight: 500 }}>DB-level security</TableCell>
                            <TableCell>
                                <Chip label="RLS policies — is_admin() function" color="success" size="small" />
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </Paper>
        </Box>
    );
};

export default SystemSettings;
