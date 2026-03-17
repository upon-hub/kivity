import React, { useState } from 'react';
import { Box, Grid, Typography, IconButton, useTheme, useMediaQuery } from '@mui/material';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import { getCalendarDays, formatDateKey } from '../../utils/calendarUtils';
import { useLanguage } from '../../contexts/LanguageContext';

interface CalendarActivity {
  id: string;
  date: string;
  title: string;
}

interface SimpleCalendarProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  activities: CalendarActivity[];
}

export const SimpleCalendar: React.FC<SimpleCalendarProps> = ({
  selectedDate,
  onDateSelect,
  activities
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [currentMonth, setCurrentMonth] = useState(new Date(selectedDate));
  const { language, t } = useLanguage();

  const isDarkMode = theme.palette.mode === 'dark';

  // Days of the week headers
  const weekdays = [t('calendar.sun'), t('calendar.mon'), t('calendar.tue'), t('calendar.wed'), t('calendar.thu'), t('calendar.fri'), t('calendar.sat')];
  
  // Helper to navigate to previous/next month
  const navigateMonth = (increment: number) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(newMonth.getMonth() + increment);
    setCurrentMonth(newMonth);
  };
  
  // Get calendar days for current month
  const calendarDays = getCalendarDays(currentMonth);

  // Check if a date has activities
  const hasActivities = (date: Date) => {
    const dateKey = formatDateKey(date);
    return activities.some(activity => {
      const activityDateKey = formatDateKey(new Date(activity.date));
      return activityDateKey === dateKey;
    });
  };

  // Check if date is today
  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  // Check if date is selected
  const isSelected = (date: Date) => {
    return date.toDateString() === selectedDate.toDateString();
  };

  return (
    <Box sx={{ width: '100%' }}>
      {/* Month navigation */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        mb: 2,
        px: 1
      }}>
        <IconButton onClick={() => navigateMonth(-1)} size="small">
          <ChevronLeft />
        </IconButton>
        
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          {currentMonth.toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-US', { month: 'long', year: 'numeric' })}
        </Typography>
        
        <IconButton onClick={() => navigateMonth(1)} size="small">
          <ChevronRight />
        </IconButton>
      </Box>

      {/* Calendar grid */}
      <Grid container spacing={0}>
        {/* Weekday headers */}
        {weekdays.map(day => (
          <Grid item xs={12/7} key={day}>
            <Box sx={{ 
              textAlign: 'center', 
              py: 1,
              fontSize: isMobile ? '0.75rem' : '0.875rem',
              fontWeight: 600,
              color: 'text.secondary'
            }}>
              {isMobile ? day.charAt(0) : day}
            </Box>
          </Grid>
        ))}

        {/* Calendar days */}
        {calendarDays.map((date, index) => (
          <Grid item xs={12/7} key={index}>
            <Box
              onClick={() => date && onDateSelect(date)}
              sx={{
                minHeight: isMobile ? 40 : 48,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: date ? 'pointer' : 'default',
                position: 'relative',
                borderRadius: '8px',
                mx: 0.5,
                my: 0.25,
                fontSize: isMobile ? '0.875rem' : '1rem',
                fontWeight: date && isSelected(date) ? 600 : 400,
                color: date 
                  ? isToday(date)
                    ? theme.palette.primary.main
                    : isSelected(date)
                      ? theme.palette.primary.contrastText
                      : 'text.primary'
                  : 'transparent',
                backgroundColor: date && isSelected(date)
                  ? theme.palette.primary.main
                  : date && isToday(date)
                    ? isDarkMode
                      ? 'rgba(255, 255, 255, 0.1)'
                      : 'rgba(25, 118, 210, 0.1)'
                    : 'transparent',
                '&:hover': date ? {
                  backgroundColor: isSelected(date)
                    ? theme.palette.primary.main
                    : isDarkMode
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(0, 0, 0, 0.04)'
                } : {},
                transition: 'all 0.2s ease'
              }}
            >
              {date?.getDate()}
              
              {/* Activity indicator */}
              {date && hasActivities(date) && (
                <Box
                  sx={{
                    position: 'absolute',
                    bottom: 2,
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    backgroundColor: isSelected(date)
                      ? theme.palette.primary.contrastText
                      : theme.palette.primary.main
                  }}
                />
              )}
            </Box>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};