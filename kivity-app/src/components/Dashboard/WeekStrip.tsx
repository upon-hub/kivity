import React from 'react';
import { Box, Paper, Typography, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';

interface WeekStripProps {
  activities: Activity[];
  children: Child[];
  onDayClick: (dateStr: string) => void;
}

interface WeekDay {
  date: Date;
  label: string;
  dateStr: string;
}

function getWeekDays(): WeekDay[] {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  return ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return { date: d, label, dateStr: `${yyyy}-${mm}-${dd}` };
  });
}

function getTodayStr(): string {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

function getDotsForDay(
  dateStr: string,
  activities: Activity[],
  children: Child[]
): { colors: string[]; extraCount: number } {
  const MAX_DOTS = 4;
  const dayActivities = activities.filter(a => a.date === dateStr);
  const colors = dayActivities.slice(0, MAX_DOTS).map(a => {
    const childIds = a.children?.length ? a.children : a.childId ? [a.childId] : [];
    const child = children.find(c => childIds.includes(c.id ?? ''));
    return child?.colorCode || a.colorCode || '#06B6D4';
  });
  return { colors, extraCount: Math.max(0, dayActivities.length - MAX_DOTS) };
}

export const WeekStrip: React.FC<WeekStripProps> = ({ activities, children, onDayClick }) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const weekDays = getWeekDays();
  const todayStr = getTodayStr();

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.5, sm: 2 },
        mb: 2,
        borderRadius: '16px',
        border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
        background: isDarkMode
          ? 'linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)'
          : 'rgba(255,255,255,0.9)',
      }}
    >
      <Box sx={{ display: 'flex', gap: { xs: 0.5, sm: 1 }, justifyContent: 'space-between' }}>
        {weekDays.map(({ date, label, dateStr }) => {
          const isToday = dateStr === todayStr;
          const { colors, extraCount } = getDotsForDay(dateStr, activities, children);

          return (
            <Box
              key={dateStr}
              onClick={() => onDayClick(dateStr)}
              sx={{
                flex: 1,
                textAlign: 'center',
                cursor: 'pointer',
                px: { xs: 0.25, sm: 0.5 },
                py: 1,
                borderRadius: '10px',
                transition: 'background 0.15s ease',
                '&:hover': {
                  bgcolor: alpha(theme.palette.primary.main, isDarkMode ? 0.12 : 0.07),
                },
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  color: isToday ? theme.palette.primary.main : theme.palette.text.secondary,
                  fontWeight: isToday ? 700 : 500,
                  fontSize: '0.68rem',
                  lineHeight: 1.2,
                  mb: 0.5,
                }}
              >
                {label}
              </Typography>
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 0.75,
                  bgcolor: isToday ? theme.palette.primary.main : 'transparent',
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: isToday ? 700 : 500,
                    fontSize: '0.82rem',
                    color: isToday ? '#fff' : theme.palette.text.primary,
                    lineHeight: 1,
                  }}
                >
                  {date.getDate()}
                </Typography>
              </Box>
              <Box
                sx={{
                  display: 'flex',
                  gap: '2px',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  minHeight: 8,
                }}
              >
                {colors.map((color, i) => (
                  <Box
                    key={i}
                    sx={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      bgcolor: color,
                      flexShrink: 0,
                    }}
                  />
                ))}
                {extraCount > 0 && (
                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: '0.6rem',
                      color: theme.palette.text.secondary,
                      lineHeight: '7px',
                    }}
                  >
                    +{extraCount}
                  </Typography>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
};
