import React from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Switch,
  FormControlLabel,
  TextField,
  Chip,
  Stack,
  useTheme,
  alpha,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent
} from '@mui/material';
import {
  Bedtime as QuietIcon,
  Schedule as TimeIcon,
  CalendarToday as DayIcon
} from '@mui/icons-material';
import { QuietHours } from '../../services/notificationService';

interface QuietHoursConfigProps {
  quietHours: QuietHours;
  onChange: (quietHours: QuietHours) => void;
  disabled?: boolean;
}

const DAYS_OF_WEEK = [
  { value: 'monday', label: 'Mon' },
  { value: 'tuesday', label: 'Tue' },
  { value: 'wednesday', label: 'Wed' },
  { value: 'thursday', label: 'Thu' },
  { value: 'friday', label: 'Fri' },
  { value: 'saturday', label: 'Sat' },
  { value: 'sunday', label: 'Sun' }
];

const QuietHoursConfig: React.FC<QuietHoursConfigProps> = ({ quietHours, onChange, disabled }) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  const handleToggle = () => {
    onChange({ ...quietHours, enabled: !quietHours.enabled });
  };

  const handleTimeChange = (field: 'startTime' | 'endTime', value: string) => {
    onChange({ ...quietHours, [field]: value });
  };

  const handleDayToggle = (day: string) => {
    const days = quietHours.days.includes(day)
      ? quietHours.days.filter(d => d !== day)
      : [...quietHours.days, day];
    onChange({ ...quietHours, days });
  };

  const handleAllDaysToggle = () => {
    onChange({ ...quietHours, days: quietHours.days.length === 0 ? [] : [] });
  };

  return (
    <Card
      sx={{
        borderRadius: '16px',
        background: isDarkMode
          ? alpha('#1E293B', 0.6)
          : alpha('#FFFFFF', 0.9),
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
                  ? alpha('#8B5CF6', 0.2)
                  : alpha('#8B5CF6', 0.1),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <QuietIcon sx={{ color: '#8B5CF6', fontSize: '1.5rem' }} />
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
                Quiet Hours
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: isDarkMode ? alpha('#FFFFFF', 0.6) : alpha('#1E293B', 0.6),
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                }}
              >
                Silence notifications during specific hours
              </Typography>
            </Box>
          </Box>

          <Switch
            checked={quietHours.enabled}
            onChange={handleToggle}
            disabled={disabled}
            sx={{
              '& .MuiSwitch-switchBase.Mui-checked': {
                color: '#8B5CF6',
                '&:hover': {
                  backgroundColor: alpha('#8B5CF6', 0.08)
                }
              },
              '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                backgroundColor: '#8B5CF6'
              }
            }}
          />
        </Box>

        {quietHours.enabled && (
          <Stack spacing={3}>
            {/* Time Range */}
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <TimeIcon sx={{ color: '#06B6D4', fontSize: '1.25rem' }} />
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 600,
                    color: isDarkMode ? '#FFFFFF' : '#1E293B',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                  }}
                >
                  Time Range
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <TextField
                  type="time"
                  label="Start Time"
                  value={quietHours.startTime}
                  onChange={(e) => handleTimeChange('startTime', e.target.value)}
                  disabled={disabled}
                  sx={{
                    flex: 1,
                    minWidth: '140px',
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      '&:hover fieldset': {
                        borderColor: '#06B6D4'
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#06B6D4'
                      }
                    },
                    '& .MuiInputLabel-root': {
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      '&.Mui-focused': {
                        color: '#06B6D4'
                      }
                    }
                  }}
                  InputLabelProps={{ shrink: true }}
                />

                <TextField
                  type="time"
                  label="End Time"
                  value={quietHours.endTime}
                  onChange={(e) => handleTimeChange('endTime', e.target.value)}
                  disabled={disabled}
                  sx={{
                    flex: 1,
                    minWidth: '140px',
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '12px',
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      '&:hover fieldset': {
                        borderColor: '#06B6D4'
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#06B6D4'
                      }
                    },
                    '& .MuiInputLabel-root': {
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      '&.Mui-focused': {
                        color: '#06B6D4'
                      }
                    }
                  }}
                  InputLabelProps={{ shrink: true }}
                />
              </Box>

              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  mt: 1,
                  color: isDarkMode ? alpha('#FFFFFF', 0.5) : alpha('#1E293B', 0.5),
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                }}
              >
                Notifications will be silenced from {quietHours.startTime} to {quietHours.endTime}
              </Typography>
            </Box>

            {/* Days of Week */}
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <DayIcon sx={{ color: '#06B6D4', fontSize: '1.25rem' }} />
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 600,
                    color: isDarkMode ? '#FFFFFF' : '#1E293B',
                    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                  }}
                >
                  Active Days
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {DAYS_OF_WEEK.map(day => (
                  <Chip
                    key={day.value}
                    label={day.label}
                    onClick={() => handleDayToggle(day.value)}
                    disabled={disabled}
                    sx={{
                      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                      fontWeight: 500,
                      borderRadius: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      ...(quietHours.days.length === 0 || quietHours.days.includes(day.value)
                        ? {
                            backgroundColor: '#8B5CF6',
                            color: '#FFFFFF',
                            '&:hover': {
                              backgroundColor: alpha('#8B5CF6', 0.8)
                            }
                          }
                        : {
                            backgroundColor: isDarkMode ? alpha('#FFFFFF', 0.1) : alpha('#1E293B', 0.05),
                            color: isDarkMode ? alpha('#FFFFFF', 0.6) : alpha('#1E293B', 0.6),
                            border: `1px solid ${isDarkMode ? alpha('#FFFFFF', 0.2) : alpha('#1E293B', 0.2)}`,
                            '&:hover': {
                              backgroundColor: isDarkMode ? alpha('#FFFFFF', 0.15) : alpha('#1E293B', 0.1)
                            }
                          })
                    }}
                  />
                ))}
              </Box>

              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  mt: 1,
                  color: isDarkMode ? alpha('#FFFFFF', 0.5) : alpha('#1E293B', 0.5),
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif'
                }}
              >
                {quietHours.days.length === 0
                  ? 'Active every day'
                  : `Active on ${quietHours.days.length} day${quietHours.days.length > 1 ? 's' : ''}`}
              </Typography>
            </Box>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};

export default QuietHoursConfig;
