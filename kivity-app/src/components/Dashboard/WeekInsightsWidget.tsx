import React, { useMemo } from 'react';
import { Box, Card, CardContent, Chip, Typography, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { format, startOfWeek, endOfWeek, addDays } from 'date-fns';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';
import { ConflictDetection } from '../../services/notificationService';
import { useLanguage } from '../../contexts/LanguageContext';

interface WeekInsightsWidgetProps {
  activities: Activity[];
  conflicts: ConflictDetection[];
  children: Child[];
}


const WeekInsightsWidget: React.FC<WeekInsightsWidgetProps> = ({ activities, conflicts, children }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  const insights = useMemo(() => {
    const now = new Date();
    // Mon–Sun week
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

    const weekStartStr = format(weekStart, 'yyyy-MM-dd');
    const weekEndStr = format(weekEnd, 'yyyy-MM-dd');

    // Expand recurring activities into concrete occurrences within this week.
    // Non-recurring activities are included only when their date falls in the week.
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const weekActivities: Activity[] = [];

    activities.forEach(activity => {
      if (!activity.isRecurring || !activity.recurrence) {
        if (activity.date >= weekStartStr && activity.date <= weekEndStr) {
          weekActivities.push(activity);
        }
        return;
      }

      let recurrence = activity.recurrence;
      if (typeof recurrence === 'string') {
        try { recurrence = JSON.parse(recurrence); } catch { return; }
      }
      if (!recurrence || typeof recurrence !== 'object') return;

      const recEndDate = recurrence.endDate ? recurrence.endDate.substring(0, 10) : null;

      for (let i = 0; i < 7; i++) {
        const d = addDays(weekStart, i);
        const dStr = format(d, 'yyyy-MM-dd');
        if (recEndDate && dStr > recEndDate) break;

        const dayName = dayNames[d.getDay()];
        let occursOnDay = false;

        if (recurrence.pattern === 'daily') {
          occursOnDay = true;
        } else if (recurrence.pattern === 'weekly' && Array.isArray(recurrence.days)) {
          occursOnDay = recurrence.days.map((x: string) => x.toLowerCase()).includes(dayName);
        } else if (recurrence.pattern === 'monthly') {
          const origDate = new Date(activity.date);
          occursOnDay = origDate.getDate() === d.getDate();
        }

        if (occursOnDay) {
          weekActivities.push({ ...activity, date: dStr });
        }
      }
    });

    // Count unique children involved
    const childIdSet = new Set<string>();
    weekActivities.forEach(a => {
      if (a.childId) childIdSet.add(a.childId);
      a.children?.forEach(id => childIdSet.add(id));
    });
    const childCount = childIdSet.size;

    // Find busiest day
    const dayCounts: Record<string, number> = {};
    for (let i = 0; i < 7; i++) {
      const d = format(addDays(weekStart, i), 'yyyy-MM-dd');
      dayCounts[d] = 0;
    }
    weekActivities.forEach(a => {
      if (dayCounts[a.date] !== undefined) dayCounts[a.date]++;
    });
    const busiestEntry = Object.entries(dayCounts).reduce((best, cur) => cur[1] > best[1] ? cur : best, ['', 0]);
    const dayKeys = ['calendar.sunday', 'calendar.monday', 'calendar.tuesday', 'calendar.wednesday', 'calendar.thursday', 'calendar.friday', 'calendar.saturday'];
    const busiestDay = busiestEntry[1] > 0 ? t(dayKeys[new Date(busiestEntry[0] + 'T12:00:00').getDay()]) : null;

    const locale = language === 'zh' ? 'zh-CN' : 'en-US';
    const weekLabel = `${weekStart.toLocaleDateString(locale, { month: 'short', day: 'numeric' })}–${weekEnd.toLocaleDateString(locale, { month: 'short', day: 'numeric' })}`;

    return {
      weekLabel,
      activityCount: weekActivities.length,
      childCount,
      conflictCount: conflicts.length,
      busiestDay,
    };
  }, [activities, conflicts, t, language]);

  const isEmpty = insights.activityCount === 0 && insights.conflictCount === 0;

  return (
    <Card
      elevation={0}
      sx={{
        mb: 2,
        borderRadius: '12px',
        background: alpha(theme.palette.primary.main, 0.06),
        border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}`,
      }}
    >
      <CardContent sx={{ py: 1.5, px: 2, '&:last-child': { pb: 1.5 } }}>
        {isEmpty ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography
              variant="caption"
              sx={{ fontWeight: 700, letterSpacing: '0.08em', color: theme.palette.primary.main, flexShrink: 0 }}
            >
              {`${t('weekInsights.thisWeek')} (${insights.weekLabel})`}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              onClick={() => navigate('/calendar')}
              sx={{
                cursor: 'pointer',
                textDecoration: 'underline',
                textDecorationColor: alpha(theme.palette.text.secondary, 0.4),
                '&:hover': {
                  color: theme.palette.primary.main,
                  textDecorationColor: theme.palette.primary.main,
                }
              }}
            >
              {t('weekInsights.scheduleFirst')}
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
            <Typography
              variant="caption"
              sx={{ fontWeight: 700, letterSpacing: '0.08em', color: theme.palette.primary.main, flexShrink: 0 }}
            >
              {`${t('weekInsights.thisWeek')} (${insights.weekLabel})`}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
              {insights.activityCount} {insights.activityCount === 1 ? t('weekInsights.activity') : t('weekInsights.activities')}
            </Typography>
            {insights.childCount > 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
                · {insights.childCount} {insights.childCount === 1 ? t('weekInsights.child') : t('weekInsights.children')}
              </Typography>
            )}
            {insights.conflictCount > 0 && (
              <Chip
                label={`${insights.conflictCount} ${insights.conflictCount === 1 ? t('weekInsights.conflict') : t('weekInsights.conflicts')}`}
                size="small"
                color="warning"
                onClick={() => navigate('/calendar')}
                sx={{ height: 22, fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer' }}
                clickable
              />
            )}
            {insights.busiestDay && (
              <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
                · {t('weekInsights.busiest')}: <strong>{insights.busiestDay}</strong>
              </Typography>
            )}
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default WeekInsightsWidget;
