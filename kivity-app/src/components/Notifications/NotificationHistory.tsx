import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  IconButton,
  Collapse,
  Stack,
  CircularProgress,
  useTheme,
  alpha,
  Button,
  Divider
} from '@mui/material';
import {
  History as HistoryIcon,
  Email as EmailIcon,
  Notifications as PushIcon,
  Sms as SmsIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  DoNotDisturb as SuppressedIcon,
  ExpandMore as ExpandIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import {
  getNotificationHistory,
  getNotificationStats,
  clearOldNotificationLogs
} from '../../services/notificationService';
import { formatDistanceToNow } from 'date-fns';

export interface NotificationLog {
  id: string;
  type: string;
  status: string;
  title: string;
  message: string;
  sentAt: string;
}

interface NotificationHistoryProps {
  userId: string;
}

const NotificationHistory: React.FC<NotificationHistoryProps> = ({ userId }) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [stats, setStats] = useState({
    totalSent: 0,
    totalFailed: 0,
    totalSuppressed: 0,
    byType: {} as Record<string, number>
  });
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [clearing, setClearing] = useState(false);

  const loadHistory = async () => {
    if (!userId) return;

    try {
      setLoading(true);
      const [history, statistics] = await Promise.all([
        getNotificationHistory(userId),
        getNotificationStats(userId)
      ]);
      setLogs(history);
      setStats(statistics);
    } catch (error) {
      console.error('Error loading notification history:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [userId]);

  const handleClearOld = async () => {
    setClearing(true);
    try {
      await clearOldNotificationLogs();
      const deletedCount = 0; // The API doesn't return count so default to 0
      await loadHistory();
      console.log(`Cleared ${deletedCount} old notification logs`);
    } catch (error) {
      console.error('Error clearing old logs:', error);
    } finally {
      setClearing(false);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'email':
        return <EmailIcon sx={{ fontSize: '1.25rem' }} />;
      case 'push':
        return <PushIcon sx={{ fontSize: '1.25rem' }} />;
      case 'sms':
        return <SmsIcon sx={{ fontSize: '1.25rem' }} />;
      default:
        return <HistoryIcon sx={{ fontSize: '1.25rem' }} />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent':
        return <SuccessIcon sx={{ color: '#10B981', fontSize: '1.25rem' }} />;
      case 'failed':
        return <ErrorIcon sx={{ color: '#EF4444', fontSize: '1.25rem' }} />;
      case 'suppressed':
        return <SuppressedIcon sx={{ color: '#F59E0B', fontSize: '1.25rem' }} />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent':
        return '#10B981';
      case 'failed':
        return '#EF4444';
      case 'suppressed':
        return '#F59E0B';
      default:
        return '#6B7280';
    }
  };

  if (loading) {
    return (
      <Card
        sx={{
          borderRadius: '16px',
          background: isDarkMode ? alpha('#1E293B', 0.6) : alpha('#FFFFFF', 0.9),
          backdropFilter: 'blur(20px)',
          border: `1px solid ${isDarkMode ? alpha('#06B6D4', 0.2) : alpha('#06B6D4', 0.1)}`,
          p: 4,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        <CircularProgress sx={{ color: '#06B6D4' }} />
      </Card>
    );
  }

  return (
    <Card
      sx={{
        borderRadius: '16px',
        background: isDarkMode ? alpha('#1E293B', 0.6) : alpha('#FFFFFF', 0.9),
        backdropFilter: 'blur(20px)',
        border: `1px solid ${isDarkMode ? alpha('#06B6D4', 0.2) : alpha('#06B6D4', 0.1)}`,
        boxShadow: isDarkMode
          ? '0 8px 32px rgba(0, 0, 0, 0.4)'
          : '0 4px 24px rgba(0, 0, 0, 0.06)',
        transition: 'all 0.3s ease',
        '&:hover': {
          boxShadow: isDarkMode
            ? '0 12px 40px rgba(6, 182, 212, 0.2)'
            : '0 8px 32px rgba(6, 182, 212, 0.15)',
          transform: 'translateY(-2px)'
        }
      }}
    >
      <CardContent sx={{ p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                p: 1.5,
                borderRadius: '12px',
                background: isDarkMode
                  ? alpha('#06B6D4', 0.2)
                  : alpha('#06B6D4', 0.1),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <HistoryIcon sx={{ color: '#06B6D4', fontSize: '1.5rem' }} />
            </Box>
            <Box>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                  color: isDarkMode ? '#FFFFFF' : '#1E293B',
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                }}
              >
                Notification History
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: isDarkMode ? alpha('#FFFFFF', 0.6) : alpha('#1E293B', 0.6),
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                }}
              >
                Recent notification activity
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <IconButton
              onClick={loadHistory}
              sx={{
                color: '#06B6D4',
                '&:hover': {
                  backgroundColor: alpha('#06B6D4', 0.1)
                }
              }}
            >
              <RefreshIcon />
            </IconButton>
            <IconButton
              onClick={() => setExpanded(!expanded)}
              sx={{
                color: '#06B6D4',
                transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 0.3s',
                '&:hover': {
                  backgroundColor: alpha('#06B6D4', 0.1)
                }
              }}
            >
              <ExpandIcon />
            </IconButton>
          </Box>
        </Box>

        {/* Statistics */}
        <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: 'wrap', gap: 1 }}>
          <Chip
            icon={<SuccessIcon />}
            label={`${stats.totalSent} Sent`}
            sx={{
              backgroundColor: alpha('#10B981', 0.1),
              color: '#10B981',
              fontWeight: 600,
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
            }}
          />
          {stats.totalFailed > 0 && (
            <Chip
              icon={<ErrorIcon />}
              label={`${stats.totalFailed} Failed`}
              sx={{
                backgroundColor: alpha('#EF4444', 0.1),
                color: '#EF4444',
                fontWeight: 600,
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
              }}
            />
          )}
          {stats.totalSuppressed > 0 && (
            <Chip
              icon={<SuppressedIcon />}
              label={`${stats.totalSuppressed} Suppressed`}
              sx={{
                backgroundColor: alpha('#F59E0B', 0.1),
                color: '#F59E0B',
                fontWeight: 600,
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
              }}
            />
          )}
        </Stack>

        <Collapse in={expanded}>
          {logs.length === 0 ? (
            <Box
              sx={{
                textAlign: 'center',
                py: 4,
                color: isDarkMode ? alpha('#FFFFFF', 0.5) : alpha('#1E293B', 0.5)
              }}
            >
              <HistoryIcon sx={{ fontSize: '3rem', mb: 2, opacity: 0.5 }} />
              <Typography variant="body2" sx={{ fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
                No notification history yet
              </Typography>
            </Box>
          ) : (
            <>
              <List sx={{ p: 0 }}>
                {logs.map((log, index) => (
                  <React.Fragment key={log.id}>
                    {index > 0 && <Divider sx={{ my: 1 }} />}
                    <ListItem
                      sx={{
                        px: 0,
                        py: 1.5,
                        borderRadius: '8px',
                        '&:hover': {
                          backgroundColor: isDarkMode
                            ? alpha('#FFFFFF', 0.05)
                            : alpha('#000000', 0.02)
                        }
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 40 }}>
                        <Box
                          sx={{
                            p: 1,
                            borderRadius: '8px',
                            backgroundColor: isDarkMode
                              ? alpha(getStatusColor(log.status), 0.2)
                              : alpha(getStatusColor(log.status), 0.1),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          {getTypeIcon(log.type)}
                        </Box>
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 500,
                              color: isDarkMode ? '#FFFFFF' : '#1E293B',
                              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                            }}
                          >
                            {log.title}
                          </Typography>
                        }
                        secondary={
                          <Box>
                            <Typography
                              variant="caption"
                              sx={{
                                color: isDarkMode ? alpha('#FFFFFF', 0.6) : alpha('#1E293B', 0.6),
                                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                              }}
                            >
                              {log.message.substring(0, 60)}
                              {log.message.length > 60 ? '...' : ''}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                display: 'block',
                                color: isDarkMode ? alpha('#FFFFFF', 0.4) : alpha('#1E293B', 0.4),
                                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                                mt: 0.5
                              }}
                            >
                              {formatDistanceToNow(new Date(log.sentAt), { addSuffix: true })}
                            </Typography>
                          </Box>
                        }
                      />
                      <Box sx={{ ml: 2 }}>
                        {getStatusIcon(log.status)}
                      </Box>
                    </ListItem>
                  </React.Fragment>
                ))}
              </List>

              <Box sx={{ mt: 2, pt: 2, borderTop: `1px solid ${isDarkMode ? alpha('#FFFFFF', 0.1) : alpha('#000000', 0.1)}` }}>
                <Button
                  onClick={handleClearOld}
                  disabled={clearing}
                  startIcon={clearing ? <CircularProgress size={16} /> : <DeleteIcon />}
                  sx={{
                    textTransform: 'none',
                    color: isDarkMode ? alpha('#FFFFFF', 0.6) : alpha('#1E293B', 0.6),
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                    '&:hover': {
                      color: '#EF4444',
                      backgroundColor: alpha('#EF4444', 0.1)
                    }
                  }}
                >
                  {clearing ? 'Clearing...' : 'Clear old logs (90+ days)'}
                </Button>
              </Box>
            </>
          )}
        </Collapse>
      </CardContent>
    </Card>
  );
};

export default NotificationHistory;
