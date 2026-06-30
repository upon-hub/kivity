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
    ToggleButton,
    ToggleButtonGroup,
    MenuItem,
    Select,
    FormControl,
    InputLabel,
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
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
    supabaseAnon: import.meta.env.VITE_SUPABASE_ANON_KEY,
    stripePublicKey: import.meta.env.VITE_STRIPE_PUBLIC_KEY,
    adminEmails: import.meta.env.VITE_ADMIN_EMAILS,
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

type SmtpProvider = 'resend' | 'smtp';
type SmtpEncryption = 'tls' | 'ssl' | 'none';

const SystemSettings: React.FC = () => {
    // Email test
    const [smtpTestEmail, setSmtpTestEmail] = useState('');
    const [testResult, setTestResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [testing, setTesting] = useState(false);

    // Email config — provider toggle
    const [smtpProvider, setSmtpProvider] = useState<SmtpProvider>('resend');

    // Resend fields
    const [smtpFromEmail, setSmtpFromEmail] = useState('');
    const [smtpApiKey, setSmtpApiKey] = useState('');
    const [smtpApiKeyMasked, setSmtpApiKeyMasked] = useState(false);

    // SMTP server fields
    const [smtpHost, setSmtpHost] = useState('');
    const [smtpPort, setSmtpPort] = useState('587');
    const [smtpUsername, setSmtpUsername] = useState('');
    const [smtpPassword, setSmtpPassword] = useState('');
    const [smtpPasswordMasked, setSmtpPasswordMasked] = useState(false);
    const [smtpEncryption, setSmtpEncryption] = useState<SmtpEncryption>('tls');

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
                const [
                    provider, fromEmail, apiKey,
                    host, port, username, password, encryption,
                ] = await Promise.all([
                    getSystemSetting('smtp.provider'),
                    getSystemSetting('smtp.fromEmail'),
                    getSystemSetting('smtp.apiKey'),
                    getSystemSetting('smtp.host'),
                    getSystemSetting('smtp.port'),
                    getSystemSetting('smtp.username'),
                    getSystemSetting('smtp.password'),
                    getSystemSetting('smtp.encryption'),
                ]);

                if (provider === 'smtp') setSmtpProvider('smtp');
                if (fromEmail) setSmtpFromEmail(fromEmail);
                if (apiKey) { setSmtpApiKey(apiKey); setSmtpApiKeyMasked(true); }
                if (host) setSmtpHost(host);
                if (port) setSmtpPort(port);
                if (username) setSmtpUsername(username);
                if (password) { setSmtpPassword(password); setSmtpPasswordMasked(true); }
                if (encryption) setSmtpEncryption(encryption as SmtpEncryption);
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

            saves.push(setSystemSetting('smtp.provider', smtpProvider, 'Email provider: resend or smtp'));

            if (smtpFromEmail) {
                saves.push(setSystemSetting('smtp.fromEmail', smtpFromEmail, 'From address for outgoing emails'));
            }

            if (smtpProvider === 'resend') {
                // Only save API key if the user entered a new value (not the masked placeholder)
                if (smtpApiKey && !smtpApiKeyMasked) {
                    saves.push(setSystemSetting('smtp.apiKey', smtpApiKey, 'Resend API key'));
                }
            } else {
                // SMTP server fields
                if (smtpHost) saves.push(setSystemSetting('smtp.host', smtpHost, 'SMTP server hostname'));
                if (smtpPort) saves.push(setSystemSetting('smtp.port', smtpPort, 'SMTP server port'));
                if (smtpUsername) saves.push(setSystemSetting('smtp.username', smtpUsername, 'SMTP username'));
                if (smtpPassword && !smtpPasswordMasked) {
                    saves.push(setSystemSetting('smtp.password', smtpPassword, 'SMTP password'));
                }
                saves.push(setSystemSetting('smtp.encryption', smtpEncryption, 'SMTP encryption: tls, ssl, or none'));
            }

            await Promise.all(saves);
            setSmtpApiKeyMasked(true);
            setSmtpPasswordMasked(true);
            setSmtpSaveResult({ type: 'success', text: 'Email configuration saved. Changes take effect within 5 minutes.' });
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to save email settings.';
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
            setFeatureFlags(prev => ({ ...prev, [flagKey]: !enabled }));
        } finally {
            setFlagsSaving(prev => ({ ...prev, [flagKey]: false }));
        }
    };

    const cronUrl = typeof window !== 'undefined'
        ? `${window.location.origin}/api/push/cron`
        : 'https://kivity.app/api/push/cron';

    return (
        <Box sx={{ maxWidth: 900 }}>
            <Typography variant="h5" gutterBottom>
                System Configuration
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Read-only view of active environment variables. To change any value, update the
                corresponding environment variable in Vercel &rarr; Project Settings &rarr; Environment Variables,
                then redeploy.
            </Typography>

            {/* Supabase */}
            <Paper sx={{ mb: 3 }}>
                <Box sx={{ px: 3, pt: 2, pb: 1 }}>
                    <Typography variant="h6">Supabase (Database &amp; Auth)</Typography>
                    <Typography variant="caption" color="text.secondary">
                        Configure SMTP for auth emails: Supabase dashboard &rarr; Project Settings &rarr; Auth &rarr; SMTP Settings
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

            {/* Email / SMTP test (Supabase auth) */}
            <Paper sx={{ mb: 3 }}>
                <Box sx={{ px: 3, pt: 2, pb: 1 }}>
                    <Typography variant="h6">Auth Email Test (Supabase)</Typography>
                    <Typography variant="caption" color="text.secondary">
                        SMTP for auth emails (password reset, magic links) is configured in Supabase Auth settings, not here.
                        Use the test below to verify Supabase auth email delivery.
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

            {/* Outgoing Email Configuration */}
            <Paper sx={{ mb: 3 }}>
                <Box sx={{ px: 3, pt: 2, pb: 1 }}>
                    <Typography variant="h6">Outgoing Email Configuration</Typography>
                    <Typography variant="caption" color="text.secondary">
                        Used for activity reminders, conflict alerts, and weekly digests.
                        Choose Resend (API-based, recommended) or a traditional SMTP relay.
                        Changes take effect within 5 minutes (TTL cache).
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

                            {/* Provider toggle */}
                            <Box sx={{ mb: 3 }}>
                                <Typography variant="body2" fontWeight={500} sx={{ mb: 1 }}>
                                    Email Provider
                                </Typography>
                                <ToggleButtonGroup
                                    value={smtpProvider}
                                    exclusive
                                    onChange={(_, v) => { if (v) setSmtpProvider(v as SmtpProvider); }}
                                    size="small"
                                >
                                    <ToggleButton value="resend">Resend (Recommended)</ToggleButton>
                                    <ToggleButton value="smtp">SMTP Server</ToggleButton>
                                </ToggleButtonGroup>
                            </Box>

                            {smtpProvider === 'resend' ? (
                                /* Resend fields */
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
                                            helperText={smtpApiKeyMasked ? 'Key saved — enter new value to replace' : 'Get your API key from resend.com'}
                                        />
                                    </Grid>
                                </Grid>
                            ) : (
                                /* SMTP server fields */
                                <Grid container spacing={2}>
                                    <Grid item xs={12} sm={8}>
                                        <TextField
                                            fullWidth
                                            size="small"
                                            label="SMTP Host"
                                            value={smtpHost}
                                            onChange={e => setSmtpHost(e.target.value)}
                                            placeholder="smtp.gmail.com"
                                        />
                                    </Grid>
                                    <Grid item xs={12} sm={4}>
                                        <TextField
                                            fullWidth
                                            size="small"
                                            label="Port"
                                            type="number"
                                            value={smtpPort}
                                            onChange={e => setSmtpPort(e.target.value)}
                                            placeholder="587"
                                        />
                                    </Grid>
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
                                        <FormControl fullWidth size="small">
                                            <InputLabel>Encryption</InputLabel>
                                            <Select
                                                value={smtpEncryption}
                                                label="Encryption"
                                                onChange={e => setSmtpEncryption(e.target.value as SmtpEncryption)}
                                            >
                                                <MenuItem value="tls">TLS (port 587)</MenuItem>
                                                <MenuItem value="ssl">SSL (port 465)</MenuItem>
                                                <MenuItem value="none">None (port 25)</MenuItem>
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                    <Grid item xs={12} sm={6}>
                                        <TextField
                                            fullWidth
                                            size="small"
                                            label="Username"
                                            value={smtpUsername}
                                            onChange={e => setSmtpUsername(e.target.value)}
                                            placeholder="user@example.com"
                                        />
                                    </Grid>
                                    <Grid item xs={12} sm={6}>
                                        <TextField
                                            fullWidth
                                            size="small"
                                            label="Password"
                                            type={smtpPasswordMasked ? 'password' : 'text'}
                                            value={smtpPassword}
                                            onChange={e => {
                                                setSmtpPassword(e.target.value);
                                                setSmtpPasswordMasked(false);
                                            }}
                                            helperText={smtpPasswordMasked ? 'Password saved — enter new value to replace' : ''}
                                        />
                                    </Grid>
                                </Grid>
                            )}

                            <Box sx={{ mt: 2 }}>
                                <Button
                                    variant="contained"
                                    onClick={handleSaveSmtp}
                                    disabled={smtpSaving}
                                >
                                    {smtpSaving ? 'Saving…' : 'Save Email Configuration'}
                                </Button>
                            </Box>
                        </>
                    )}
                </Box>
            </Paper>

            {/* Push Notification Cron */}
            <Paper sx={{ mb: 3 }}>
                <Box sx={{ px: 3, pt: 2, pb: 1 }}>
                    <Typography variant="h6">Push Notification Cron</Typography>
                    <Typography variant="caption" color="text.secondary">
                        Activity reminders are delivered via a cron job. Vercel Hobby plan supports
                        once-daily crons only. For timely reminders (every 5–30 minutes), set up an
                        external cron service to call the endpoint below.
                    </Typography>
                </Box>
                <Divider />
                <Box sx={{ p: 3 }}>
                    <Alert severity="info" sx={{ mb: 2 }}>
                        <strong>Recommended:</strong> Use{' '}
                        <a href="https://cron-job.org" target="_blank" rel="noopener noreferrer">
                            cron-job.org
                        </a>{' '}
                        (free) to call this endpoint every 5 minutes for precise reminders.
                        Set the <code>Authorization</code> header to{' '}
                        <code>Bearer {'<CRON_SECRET>'}</code>.
                    </Alert>
                    <Table size="small">
                        <TableBody>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 500, width: '30%' }}>Endpoint</TableCell>
                                <TableCell>
                                    <Typography variant="body2" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                                        POST {cronUrl}
                                    </Typography>
                                </TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 500 }}>Auth Header</TableCell>
                                <TableCell>
                                    <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                                        Authorization: Bearer {'<CRON_SECRET env var>'}
                                    </Typography>
                                </TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 500 }}>Vercel built-in</TableCell>
                                <TableCell>
                                    <Chip label="Daily at 10 AM NZST (22:00 UTC)" size="small" />
                                </TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 500 }}>Tolerance window</TableCell>
                                <TableCell>
                                    <Chip label="±15 minutes (supports up to 30-min cron intervals)" size="small" />
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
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
                    <Typography variant="h6">Payment — Stripe</Typography>
                </Box>
                <Divider />
                <Table size="small">
                    <TableBody>
                        <ConfigRow label="Stripe Public Key" value={env.stripePublicKey} masked />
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
                        <ConfigRow label="VITE_ADMIN_EMAILS (nav link)" value={env.adminEmails} />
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
