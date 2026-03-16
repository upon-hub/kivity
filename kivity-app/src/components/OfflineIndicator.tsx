import React, { useState, useEffect } from 'react';
import { Snackbar, Alert, Slide } from '@mui/material';
import { WifiOff as WifiOffIcon } from '@mui/icons-material';
import { useLanguage } from '../contexts/LanguageContext';

const OfflineIndicator: React.FC = () => {
    const [isOffline, setIsOffline] = useState(!navigator.onLine);
    const { t } = useLanguage();

    useEffect(() => {
        const handleOnline = () => setIsOffline(false);
        const handleOffline = () => setIsOffline(true);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    return (
        <Snackbar
            open={isOffline}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            TransitionComponent={Slide}
            sx={{ mt: { xs: 7, sm: 8 } }} // Add margin top to avoid covering AppBar
        >
            <Alert
                icon={<WifiOffIcon fontSize="inherit" />}
                severity="error"
                variant="filled"
                sx={{ width: '100%', boxShadow: 6 }}
            >
                {t('offline.message')}
            </Alert>
        </Snackbar>
    );
};

export default OfflineIndicator;
