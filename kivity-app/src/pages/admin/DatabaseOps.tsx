import React, { useState } from 'react';
import {
    Box,
    Typography,
    Button,
    Paper,
    Stack,
    Alert,
    CircularProgress
} from '@mui/material';
import { Backup as BackupIcon, Restore as RestoreIcon } from '@mui/icons-material';
import api from '../../services/api';

const DatabaseOps: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<string | null>(null);

    const handleBackup = async () => {
        setLoading(true);
        setResult(null);
        try {
            const response = await api.post('/admin/backup');
            setResult(`Backup Success: ${response.data.log.fileName} (${response.data.log.sizeBytes} bytes)`);
        } catch (error) {
            setResult('Backup Failed. Check server logs.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box>
            <Typography variant="h5" gutterBottom>Database Maintenance</Typography>

            <Paper sx={{ p: 4, maxWidth: 600 }}>
                <Typography variant="body1" paragraph>
                    Create a full SQL dump of the PostgreSQL database. This file will be stored on the server's filesystem.
                </Typography>

                <Stack direction="row" spacing={2} alignItems="center">
                    <Button
                        variant="contained"
                        startIcon={<BackupIcon />}
                        onClick={handleBackup}
                        disabled={loading}
                    >
                        {loading ? <CircularProgress size={24} /> : 'Create Backup Now'}
                    </Button>

                    <Button variant="outlined" color="warning" startIcon={<RestoreIcon />} disabled>
                        Restore (Manual Only)
                    </Button>
                </Stack>

                {result && (
                    <Alert severity={result.includes('Success') ? 'success' : 'error'} sx={{ mt: 3 }}>
                        {result}
                    </Alert>
                )}
            </Paper>
        </Box>
    );
};

export default DatabaseOps;
