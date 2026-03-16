import React from 'react';
import { Box, Paper, Typography, Grid, Button, Alert, AlertTitle, IconButton, useTheme, alpha } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { Close as CloseIcon } from '@mui/icons-material';
import { useDashboardAlerts } from '../../hooks/useDashboardAlerts';
import { useLanguage } from '../../contexts/LanguageContext';
import { UserProfile } from '../../services/userService';

interface DashboardAlertsProps {
    alerts: ReturnType<typeof useDashboardAlerts>;
    userProfile: UserProfile | null;
}

export const DashboardAlerts: React.FC<DashboardAlertsProps> = ({ alerts, userProfile }) => {
    const { t } = useLanguage();
    const navigate = useNavigate();
    const theme = useTheme();
    const isDarkMode = theme.palette.mode === 'dark';

    return (
        <Box sx={{ mb: 3 }}>
            {/* Co-Parenting CTA Banner */}
            {userProfile && !userProfile.isPremium && alerts.showCoparentCTA && (
                <Alert
                    severity="info"
                    sx={{
                        mb: 3,
                        borderRadius: '16px',
                        bgcolor: alpha('#06B6D4', 0.1),
                        border: `1px solid ${alpha('#06B6D4', 0.3)}`,
                        backdropFilter: 'blur(10px)',
                        '& .MuiAlert-icon': { color: '#06B6D4' }
                    }}
                    action={
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                            <Button
                                size="small"
                                variant="contained"
                                onClick={() => navigate('/co-parent-management')}
                                sx={{ bgcolor: '#06B6D4', '&:hover': { bgcolor: '#7C3AED' }, borderRadius: '8px' }}
                            >
                                {t('dashboardAlerts.learnMore')}
                            </Button>
                            <IconButton size="small" onClick={alerts.dismissCoparentCTA}>
                                <CloseIcon fontSize="small" />
                            </IconButton>
                        </Box>
                    }
                >
                    <AlertTitle sx={{ fontWeight: 600, color: '#06B6D4' }}>
                        {t('dashboardAlerts.unlockCoParent')}
                    </AlertTitle>
                    <Typography variant="body2" sx={{ color: isDarkMode ? alpha('#fff', 0.8) : alpha('#000', 0.7) }}>
                        {t('dashboardAlerts.unlockCoParentDesc')}
                    </Typography>
                </Alert>
            )}

            {/* Conflicts Alert */}
            {alerts.conflicts.length > 0 && (
                <Alert
                    severity="warning"
                    sx={{ mb: 3, borderRadius: '16px', backdropFilter: 'blur(10px)' }}
                    action={
                        <IconButton size="small" onClick={() => {
                            if (alerts.conflicts[0]?.id) {
                                alerts.handleDismissConflict(alerts.conflicts[0].id);
                            }
                        }}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    }
                >
                    <AlertTitle sx={{ fontWeight: 600 }}>{t('dashboard.schedulingConflicts')}</AlertTitle>
                    {alerts.conflicts.length} {t('dashboardAlerts.conflicts')}
                    {alerts.conflicts.slice(0, 2).map((conflict, idx) => {
                        const acts = conflict.conflictingActivities as Array<{ title?: string }>;
                        if (!acts || acts.length < 2) return null;
                        return (
                            <Typography key={idx} variant="caption" sx={{ display: 'block', mt: 0.5, opacity: 0.85 }}>
                                • "{acts[0]?.title}" &amp; "{acts[1]?.title}"
                            </Typography>
                        );
                    })}
                </Alert>
            )}

            {/* Action Items Widget */}
            {(alerts.pendingInvites.length > 0 || alerts.notificationPermission === 'default') && (
                <Paper
                    elevation={0}
                    sx={{
                        p: 2,
                        mb: 3,
                        borderRadius: '16px',
                        border: `1px solid ${isDarkMode ? alpha('#EF4444', 0.3) : alpha('#EF4444', 0.2)}`,
                        bgcolor: isDarkMode ? alpha('#EF4444', 0.05) : alpha('#EF4444', 0.02),
                        backdropFilter: 'blur(10px)'
                    }}
                >
                    <Typography variant="h6" sx={{ color: '#EF4444', fontWeight: 'bold', mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <span role="img" aria-label="alert">⚠️</span> {t('dashboardAlerts.actionItems')}
                    </Typography>

                    <Grid container spacing={2}>
                        {alerts.pendingInvites.length > 0 && (
                            <Grid item xs={12} sm={6}>
                                <Alert
                                    severity="warning"
                                    icon={false}
                                    sx={{ borderRadius: '12px', bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}
                                    action={
                                        <Button size="small" variant="contained" color="warning" onClick={() => navigate('/co-parent-management')} sx={{ borderRadius: '8px' }}>
                                            {t('dashboardAlerts.review')}
                                        </Button>
                                    }
                                >
                                    <Typography variant="subtitle2" fontWeight="bold">{t('dashboardAlerts.pendingInvite')}</Typography>
                                    <Typography variant="body2" color="text.secondary">{t('dashboardAlerts.pendingInviteDesc').replace('{n}', String(alerts.pendingInvites.length))}</Typography>
                                </Alert>
                            </Grid>
                        )}

                        {alerts.notificationPermission === 'default' && (
                            <Grid item xs={12} sm={6}>
                                <Alert
                                    severity="info"
                                    icon={false}
                                    sx={{ borderRadius: '12px', bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}
                                    action={
                                        <Button size="small" variant="outlined" color="info" onClick={alerts.handleRequestPush} sx={{ borderRadius: '8px' }}>
                                            {t('dashboardAlerts.enable')}
                                        </Button>
                                    }
                                >
                                    <Typography variant="subtitle2" fontWeight="bold">{t('dashboardAlerts.enableNotifications')}</Typography>
                                    <Typography variant="body2" color="text.secondary">{t('dashboardAlerts.enableNotificationsDesc')}</Typography>
                                </Alert>
                            </Grid>
                        )}
                    </Grid>
                </Paper>
            )}
        </Box>
    );
};
