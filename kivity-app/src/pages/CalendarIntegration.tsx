import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Switch,
  FormControlLabel,
  Divider,
  useTheme,
  alpha,
  Button,
  Snackbar,
  Alert,
  useMediaQuery,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  CircularProgress,
  AlertTitle,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText,
  LinearProgress
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Sync as SyncIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Settings as SettingsIcon,
  ArrowBack as BackIcon,
  CloudSync as CloudSyncIcon,
  Schedule as ScheduleIcon,
  Notifications as NotificationsIcon,
  Link as LinkIcon,
  LinkOff as UnlinkIcon,
  Download as DownloadIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  calendarIntegrationService, 
  CalendarProvider, 
  CalendarSyncSettings 
} from '../services/calendarIntegrationService';
import { getAllAccessibleActivities } from '../services/activityService';
import { getAllAccessibleChildProfiles } from '../services/childProfileService';
import { Activity } from '../types/activity';
import { Child } from '../types/child';

type SnackbarState = {
  open: boolean;
  message: string;
  severity: 'success' | 'error' | 'warning' | 'info';
};

const CalendarIntegration: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';
  const { user } = useAuth();
  
  const [providers, setProviders] = useState<CalendarProvider[]>([]);
  const [syncSettings, setSyncSettings] = useState<CalendarSyncSettings>({
    enabled: false,
    providers: [],
    syncDirection: 'export',
    conflictResolution: 'kivity_priority',
    reminderSync: true
  });
  
  const [loading, setLoading] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportResults, setExportResults] = useState<{ success: number; failed: number; errors: string[] } | null>(null);
  
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: '',
    severity: 'success'
  });

  useEffect(() => {
    loadProviders();
    loadSyncSettings();
  }, []);

  const loadProviders = () => {
    const availableProviders = calendarIntegrationService.getAvailableProviders();
    setProviders(availableProviders);
  };

  const loadSyncSettings = () => {
    // Load from localStorage or use defaults
    const savedSettings = localStorage.getItem('calendar_sync_settings');
    if (savedSettings) {
      setSyncSettings(JSON.parse(savedSettings));
    }
  };

  const saveSyncSettings = (newSettings: CalendarSyncSettings) => {
    setSyncSettings(newSettings);
    localStorage.setItem('calendar_sync_settings', JSON.stringify(newSettings));
  };

  const handleProviderConnect = async (provider: CalendarProvider) => {
    if (provider.authUrl) {
      // Open OAuth flow in popup
      const popup = window.open(
        provider.authUrl,
        'calendar_auth',
        'width=500,height=600,scrollbars=yes,resizable=yes'
      );

      // Listen for auth completion
      const checkClosed = setInterval(() => {
        if (popup?.closed) {
          clearInterval(checkClosed);
          // Refresh providers to check connection status
          loadProviders();
          setSnackbar({
            open: true,
            message: `${provider.name} connection completed. Please check the status.`,
            severity: 'info'
          });
        }
      }, 1000);
    }
  };

  const handleProviderDisconnect = async (provider: CalendarProvider) => {
    try {
      setLoading(true);
      await calendarIntegrationService.disconnectProvider(provider.id);
      loadProviders();
      setSnackbar({
        open: true,
        message: `Disconnected from ${provider.name}`,
        severity: 'success'
      });
    } catch (error) {
      setSnackbar({
        open: true,
        message: `Failed to disconnect from ${provider.name}`,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBulkExport = async () => {
    try {
      setLoading(true);
      setExportProgress(0);
      setExportDialogOpen(true);

      // Get all activities and children
      const activities = await getAllAccessibleActivities(user?.uid || '');
      const children = await getAllAccessibleChildProfiles(user?.uid || '');

      // Get connected providers
      const connectedProviders = providers
        .filter(p => p.isConnected)
        .map(p => p.id);

      if (connectedProviders.length === 0) {
        throw new Error('No calendar providers connected');
      }

      // Export activities
      const results = await calendarIntegrationService.bulkExportActivities(
        activities,
        children,
        connectedProviders
      );

      setExportResults(results);
      setExportProgress(100);

      setSnackbar({
        open: true,
        message: `Export completed: ${results.success} successful, ${results.failed} failed`,
        severity: results.failed > 0 ? 'warning' : 'success'
      });

    } catch (error) {
      setSnackbar({
        open: true,
        message: `Export failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMobileExport = async () => {
    try {
      setLoading(true);

      // Get all activities and children
      const activities = await getAllAccessibleActivities(user?.uid || '');
      const children = await getAllAccessibleChildProfiles(user?.uid || '');

      if (activities.length === 0) {
        setSnackbar({
          open: true,
          message: 'No activities to export',
          severity: 'info'
        });
        return;
      }

      // Download ICS file for mobile import
      const filename = `kivity_family_calendar_${new Date().toISOString().split('T')[0]}.ics`;
      calendarIntegrationService.downloadICSFile(activities, children, filename);

      setSnackbar({
        open: true,
        message: `📱 Calendar file downloaded! You can now import it to your mobile calendar app.`,
        severity: 'success'
      });

    } catch (error) {
      setSnackbar({
        open: true,
        message: `Failed to export calendar: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  const connectedProvidersCount = providers.filter(p => p.isConnected).length;

  return (
    <Box sx={{ 
      p: isMobile ? 1 : 2, 
      backgroundColor: isDarkMode ? 'transparent' : '#f5f5f5', 
      minHeight: '100vh',
      color: isDarkMode ? '#EAEAEA' : '#333333' 
    }}>
      {/* Header */}
      <Paper sx={{ 
        p: isMobile ? 1.5 : 2.5, 
        mb: 2, 
        backgroundColor: isDarkMode ? '#121212' : '#ffffff',
        borderRadius: '14px',
        boxShadow: isDarkMode 
          ? '0 4px 20px rgba(0, 0, 0, 0.25)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Button
            startIcon={<BackIcon />}
            onClick={() => navigate('/settings')}
            sx={{ mr: 2, color: isDarkMode ? '#9CA3AF' : '#666666' }}
          >
            Back to Settings
          </Button>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <CalendarIcon sx={{ mr: 2, color: '#06B6D4', fontSize: '2rem' }} />
          <Typography 
            variant={isMobile ? "h5" : "h4"} 
            sx={{ 
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontWeight: 600,
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Calendar Integration
          </Typography>
        </Box>
        
        <Typography 
          variant="body1" 
          sx={{ 
            color: isDarkMode ? '#9CA3AF' : '#666666',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
          }}
        >
          Synchronize your Kivity activities with external calendar providers
        </Typography>
      </Paper>

      {/* Status Overview */}
      <Paper sx={{
        p: 3,
        mb: 3,
        borderRadius: '16px',
        backgroundColor: isDarkMode ? '#121212' : '#ffffff',
        boxShadow: isDarkMode
          ? '0 4px 20px rgba(0, 0, 0, 0.25)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <CloudSyncIcon sx={{ mr: 1, color: '#06B6D4' }} />
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 600,
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Sync Status
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Chip
            icon={connectedProvidersCount > 0 ? <CheckIcon /> : <ErrorIcon />}
            label={`${connectedProvidersCount} Provider${connectedProvidersCount !== 1 ? 's' : ''} Connected`}
            color={connectedProvidersCount > 0 ? 'success' : 'default'}
            variant={connectedProvidersCount > 0 ? 'filled' : 'outlined'}
          />
          
          <FormControlLabel
            control={
              <Switch 
                checked={syncSettings.enabled} 
                onChange={(e) => saveSyncSettings({ ...syncSettings, enabled: e.target.checked })}
                color="primary"
              />
            }
            label="Enable Calendar Sync"
          />
        </Box>

        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          {connectedProvidersCount > 0 && (
            <Button
              variant="contained"
              startIcon={<SyncIcon />}
              onClick={handleBulkExport}
              disabled={loading || !syncSettings.enabled}
              sx={{
                background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
                borderRadius: '12px',
                fontWeight: 500,
                textTransform: 'none',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                boxShadow: '0 4px 12px rgba(6, 182, 212, 0.3)',
                '&:hover': {
                  boxShadow: '0 6px 16px rgba(6, 182, 212, 0.45)',
                }
              }}
            >
              {loading ? <CircularProgress size={20} /> : 'Export to Connected Calendars'}
            </Button>
          )}
          
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={handleMobileExport}
            disabled={loading}
            sx={{
              borderColor: '#10B981',
              color: '#10B981',
              borderRadius: '12px',
              fontWeight: 500,
              textTransform: 'none',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              '&:hover': {
                borderColor: '#059669',
                backgroundColor: alpha('#10B981', 0.05)
              }
            }}
          >
            Download Mobile Calendar File
          </Button>
        </Box>
      </Paper>

      {/* Calendar Providers */}
      <Paper sx={{
        p: 3,
        mb: 3,
        borderRadius: '16px',
        backgroundColor: isDarkMode ? '#121212' : '#ffffff',
        boxShadow: isDarkMode
          ? '0 4px 20px rgba(0, 0, 0, 0.25)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <LinkIcon sx={{ mr: 1, color: '#06B6D4' }} />
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 600,
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Calendar Providers
          </Typography>
        </Box>
        
        <Divider sx={{ mb: 3, backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
        
        <List>
          {providers.map((provider) => (
            <ListItem
              key={provider.id}
              sx={{
                borderRadius: '12px',
                mb: 2,
                backgroundColor: isDarkMode 
                  ? alpha('#06B6D4', 0.1) 
                  : alpha('#06B6D4', 0.05),
                border: `1px solid ${isDarkMode 
                  ? alpha('#06B6D4', 0.3) 
                  : alpha('#06B6D4', 0.2)}`,
              }}
            >
              <ListItemIcon>
                <Typography variant="h4">{provider.icon}</Typography>
              </ListItemIcon>
              
              <ListItemText
                primary={
                  <Typography 
                    variant="h6" 
                    sx={{ 
                      fontWeight: 600,
                      color: isDarkMode ? '#FFFFFF' : '#333333',
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    }}
                  >
                    {provider.name}
                  </Typography>
                }
                secondary={
                  <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                    <Chip
                      icon={provider.isConnected ? <CheckIcon /> : <ErrorIcon />}
                      label={provider.isConnected ? 'Connected' : 'Not Connected'}
                      size="small"
                      color={provider.isConnected ? 'success' : 'default'}
                      variant={provider.isConnected ? 'filled' : 'outlined'}
                    />
                  </Box>
                }
              />
              
              <Box>
                {provider.isConnected ? (
                  <Button
                    variant="outlined"
                    color="error"
                    startIcon={<UnlinkIcon />}
                    onClick={() => handleProviderDisconnect(provider)}
                    disabled={loading}
                    sx={{ textTransform: 'none' }}
                  >
                    Disconnect
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    startIcon={<LinkIcon />}
                    onClick={() => handleProviderConnect(provider)}
                    disabled={loading || !provider.authUrl}
                    sx={{
                      background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
                      textTransform: 'none'
                    }}
                  >
                    Connect
                  </Button>
                )}
              </Box>
            </ListItem>
          ))}
        </List>
      </Paper>

      {/* Sync Settings */}
      <Paper sx={{
        p: 3,
        mb: 3,
        borderRadius: '16px',
        backgroundColor: isDarkMode ? '#121212' : '#ffffff',
        boxShadow: isDarkMode
          ? '0 4px 20px rgba(0, 0, 0, 0.25)'
          : '0 4px 20px rgba(0, 0, 0, 0.05)'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <SettingsIcon sx={{ mr: 1, color: '#06B6D4' }} />
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 600,
              color: isDarkMode ? '#FFFFFF' : '#333333',
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            }}
          >
            Sync Settings
          </Typography>
        </Box>
        
        <Divider sx={{ mb: 3, backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />
        
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <FormControl fullWidth>
            <InputLabel>Sync Direction</InputLabel>
            <Select
              value={syncSettings.syncDirection}
              label="Sync Direction"
              onChange={(e) => saveSyncSettings({ 
                ...syncSettings, 
                syncDirection: e.target.value as 'import' | 'export' | 'bidirectional' 
              })}
            >
              <MenuItem value="export">Export Only (Kivity → External Calendars)</MenuItem>
              <MenuItem value="import">Import Only (External Calendars → Kivity)</MenuItem>
              <MenuItem value="bidirectional">Bidirectional Sync</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Conflict Resolution</InputLabel>
            <Select
              value={syncSettings.conflictResolution}
              label="Conflict Resolution"
              onChange={(e) => saveSyncSettings({ 
                ...syncSettings, 
                conflictResolution: e.target.value as 'kivity_priority' | 'external_priority' | 'manual' 
              })}
            >
              <MenuItem value="kivity_priority">Kivity Takes Priority</MenuItem>
              <MenuItem value="external_priority">External Calendar Takes Priority</MenuItem>
              <MenuItem value="manual">Manual Resolution Required</MenuItem>
            </Select>
          </FormControl>

          <FormControlLabel
            control={
              <Switch 
                checked={syncSettings.reminderSync} 
                onChange={(e) => saveSyncSettings({ 
                  ...syncSettings, 
                  reminderSync: e.target.checked 
                })}
                color="primary"
              />
            }
            label={
              <Box>
                <Typography variant="body1">Sync Reminders</Typography>
                <Typography variant="body2" color="text.secondary">
                  Include reminder settings when syncing events
                </Typography>
              </Box>
            }
          />
        </Box>
      </Paper>

      {/* Export Progress Dialog */}
      <Dialog open={exportDialogOpen} onClose={() => setExportDialogOpen(false)}>
        <DialogTitle>Exporting Activities</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Exporting your activities to connected calendar providers...
          </DialogContentText>
          
          <LinearProgress 
            variant="determinate" 
            value={exportProgress} 
            sx={{ mb: 2 }}
          />
          
          {exportResults && (
            <Alert severity={exportResults.failed > 0 ? 'warning' : 'success'}>
              <AlertTitle>Export Complete</AlertTitle>
              <Typography variant="body2">
                Successfully exported: {exportResults.success} activities
              </Typography>
              <Typography variant="body2">
                Failed: {exportResults.failed} activities
              </Typography>
              {exportResults.errors.length > 0 && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="body2" fontWeight="bold">Errors:</Typography>
                  {exportResults.errors.slice(0, 3).map((error, index) => (
                    <Typography key={index} variant="body2" color="error">
                      • {error}
                    </Typography>
                  ))}
                  {exportResults.errors.length > 3 && (
                    <Typography variant="body2" color="text.secondary">
                      ... and {exportResults.errors.length - 3} more
                    </Typography>
                  )}
                </Box>
              )}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setExportDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          sx={{ 
            width: '100%',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            borderRadius: '10px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
          }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default CalendarIntegration; 