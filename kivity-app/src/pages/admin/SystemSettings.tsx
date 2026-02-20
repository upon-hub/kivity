import React, { useEffect, useState } from 'react';
import {
    Box,
    Typography,
    TextField,
    Button,
    Grid,
    Paper,
    Alert
} from '@mui/material';
import api from '../../services/api';

interface SystemSetting {
    key: string;
    value: string;
    description?: string;
}

const SystemSettings: React.FC = () => {
    const [settings, setSettings] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        // Fetch settings
        const loadSettings = async () => {
            try {
                const res = await api.get('/admin/settings');
                setSettings(res.data);
            } catch (err) {
                console.error(err);
            }
        };
        loadSettings();
    }, []);

    const handleChange = (key: string, value: string) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    };

    const handleSave = async (key: string) => {
        setLoading(true);
        try {
            await api.post('/admin/settings', { key, value: settings[key] });
            setMessage({ type: 'success', text: `Saved ${key}` });
        } catch (err) {
            setMessage({ type: 'error', text: `Failed to save ${key}` });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ maxWidth: 800 }}>
            <Typography variant="h5" gutterBottom>
                System Configuration
            </Typography>

            {message && (
                <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage(null)}>
                    {message.text}
                </Alert>
            )}

            {/* SMTP Settings */}
            <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h6" gutterBottom>Email (SMTP)</Typography>
                <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                        <TextField
                            fullWidth label="SMTP Host"
                            value={settings['smtp_host'] || ''}
                            onChange={(e) => handleChange('smtp_host', e.target.value)}
                        />
                    </Grid>
                    <Grid item xs={12} md={6}>
                        <Button variant="outlined" onClick={() => handleSave('smtp_host')}>Update</Button>
                    </Grid>
                </Grid>
            </Paper>

            {/* Payment Settings */}
            <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h6" gutterBottom>Payment Gateways</Typography>
                <Grid container spacing={2}>
                    <Grid item xs={12}>
                        <TextField
                            fullWidth label="PayPal Client ID"
                            value={settings['paypal_client_id'] || ''}
                            onChange={(e) => handleChange('paypal_client_id', e.target.value)}
                        />
                    </Grid>
                    <Grid item xs={12}>
                        <Button variant="contained" onClick={() => handleSave('paypal_client_id')}>Save PayPal Key</Button>
                    </Grid>
                </Grid>
            </Paper>
        </Box>
    );
};

export default SystemSettings;
