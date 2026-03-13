import React, { useState, useEffect } from 'react';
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
    Switch,
    FormControlLabel,
    CircularProgress,
} from '@mui/material';
import {
    CheckCircle as OkIcon,
    Error as MissingIcon,
} from '@mui/icons-material';
import { supabase } from '../../config/supabase';
import {
    getSystemSetting,
    setSystemSetting,
    getFeatureFlags,
    setFeatureFlag,
} from '../../services/adminService';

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

const FEATURE_FLAG_LABELS: Record<string, string> = {
    coParentMessages: 'Co-Parent Messages (live vs Coming Soon)',
};

const SystemSettings: React.FC = () => {
    // Email test
    const [smtpTestEmail, setSmtpTestEmail] = useState('');
    const [testResult, setTestResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [testing, setTesting] = useState(false);

    // SMTP config
    const [smtpFromEmail, setSmtpFromEmail] = useState('');
    const [smtpApiKey, setSmtpApiKey] = useState('');
    const [smtpApiKeyMasked, setSmtpApiKeyMasked] = useState(false);
    const [smtpSaving, setSmtpSaving] = useState(false);
    const [smtpSaveResult, setSmtpSaveResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [smtpLoading, setSmtpLoading] = useState(true);

    // Feature flags
    const [featureFlags, setFeatureFlags] = useState<Record<string, boolean>>({});
    const [flagsLoading, setFlagsLoading] = useState(true);
    const [flagsSaving, setFlagsSaving] = useState<Record<string, boolean>>({});

    useEffect(() => {
        const loadSmtp = async () => {
            try {
                const [fromEmail, apiKey] = await Promise.all([
                    getSystemSetting('smtp.fromEmail'),
                    getSystemSetting('smtp.apiKey'),
                ]);
                if (fromEmail) setSmtpFromEmail(fromEmail);
                if (apiKey) {
                    setSmtpApiKey(apiKey);
                    setSmtpApiKeyMasked(true);
                }
            } catch {
                // Not critical — fields start empty
            } finally {
                setSmtpLoading(false);
            }
        };

        const loadFlags = async () => {
            try {
                const flags = await getFeatureFlags();
                setFeatureFlags(flags);
            } catch {
                // Not critical
            } finally {
                setFlagsLoading(false);
            }
        };

        loadSmtp();
        loadFlags();
    }, []);

    const handleTestEmail = async () => {
        if (!smtpTestEmail) return;
        setTesting(true);
        setTestResult(null);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(smtpTestEmail, {
                redirectTo: `${window.location.origin}/reset-password`,
            });
            if (error) throw error;
            setTestResult({ type: 'success', text: `Test email sent to ${smtpTestEmail}. Check inbox.` });
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to send test email.';
            setTestResult({ type: 'error', text: msg });
        } finally {
            setTesting(false);
        }
    };

    const handleSaveSmtp = async () => {
        setSmtpSaving(true);
        setSmtpSaveResult(null);
        try {
            const saves: Promise<void>[] = [];
            if (smtpFromEmail) {
                saves.push(setSystemSetting('smtp.fromEmail', smtpFromEmail, 'Resend from address'));
            }
            // Only save API key if the user has entered a new value (not viewing the masked placeholder)
            if (smtpApiKey && !smtpApiKeyMasked) {
                saves.push(setSystemSetting('smtp.apiKey', smtpApiKey, 'Resend API key'));
            }
            await Promise.all(saves);
            setSmtpApiKeyMasked(true);
            setSmtpSaveResult({ type: 'success', text: 'SMTP configuration saved. Next outgoing email will use these settings.' });
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to save SMTP settings.';
            setSmtpSaveResult({ type: 'error', text: msg });
        } finally {
            setSmtpSaving(false);
        }
    };

    const handleToggleFlag = async (flagKey: string, enabled: boolean) => {
        setFlagsSaving(prev => ({ ...prev, [flagKey]: true }));
        try {
            await setFeatureFlag(flagKey, enabled);
            setFeatureFlags(prev => ({ ...prev, [flagKey]: enabled }));
        } catch {
            // Revert on failure
            setFeatureFlags(prev => ({ ...prev, [flagKey]: !enabled }));
        } finally {
            setFlagsSaving(prev => ({ ...prev, [flagKey]: false }));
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

            {/* Email Configuration (Resend) */}
            <Paper sx={{ mb: 3 }}>
                <Box sx={{ px: 3, pt: 2, pb: 1 }}>
                    <Typography variant="h6">Email Configuration (Resend)</Typography>
                    <Typography variant="caption" color="text.secondary">
                        Override the Resend API key and from-address used by the backend email service.
                        Changes take effect within 5 minutes (TTL cache). Leave blank to use server environment variables.
                    </Typography>
                </Box>
                <Divider />
                <Box sx={{ p: 3 }}>
                    {smtpLoading ? (
                        <CircularProgress size={24} />
                    ) : (
                        <>
                            {smtpSaveResult && (
                                <Alert severity={smtpSaveResult.type} sx={{ mb: 2 }} onClose={() => setSmtpSaveResult(null)}>
                                    {smtpSaveResult.text}
                                </Alert>
                            )}
                            <Grid container spacing={2}>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="From Email"
                                        type="email"
                                        value={smtpFromEmail}
                                        onChange={e => setSmtpFromEmail(e.target.value)}
                                        placeholder="noreply@kivity.app"
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="Resend API Key"
                                        type={smtpApiKeyMasked ? 'password' : 'text'}
                                        value={smtpApiKey}
                                        onChange={e => {
                                            setSmtpApiKey(e.target.value);
                                            setSmtpApiKeyMasked(false);
                                        }}
                                        placeholder="re_••••••••"
                                        helperText={smtpApiKeyMasked ? 'Key saved — enter new value to replace' : ''}
                                    />
                                </Grid>
                                <Grid item xs={12}>
                                    <Button
                                        variant="contained"
                                        onClick={handleSaveSmtp}
                                        disabled={smtpSaving || (!smtpFromEmail && !smtpApiKey)}
                                    >
                                        {smtpSaving ? 'Saving…' : 'Save Email Configuration'}
                                    </Button>
                                </Grid>
                            </Grid>
                        </>
                    )}
                </Box>
            </Paper>

            {/* Feature Flags */}
            <Paper sx={{ mb: 3 }}>
                <Box sx={{ px: 3, pt: 2, pb: 1 }}>
                    <Typography variant="h6">Feature Flags</Typography>
                    <Typography variant="caption" color="text.secondary">
                        Toggle features on or off without a deployment. Changes take effect immediately.
                    </Typography>
                </Box>
                <Divider />
                <Box sx={{ p: 3 }}>
                    {flagsLoading ? (
                        <CircularProgress size={24} />
                    ) : (
                        <Stack spacing={1}>
                            {Object.entries(FEATURE_FLAG_LABELS).map(([key, label]) => (
                                <FormControlLabel
                                    key={key}
                                    control={
                                        <Switch
                                            checked={featureFlags[key] ?? false}
                                            onChange={e => handleToggleFlag(key, e.target.checked)}
                                            disabled={flagsSaving[key] ?? false}
                                        />
                                    }
                                    label={
                                        <Stack direction="row" alignItems="center" spacing={1}>
                                            <Typography variant="body2">{label}</Typography>
                                            {flagsSaving[key] && <CircularProgress size={14} />}
                                        </Stack>
                                    }
                                />
                            ))}
                        </Stack>
                    )}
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
