import React, { memo } from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Box,
  Chip,
  IconButton,
  Avatar,
  Tooltip,
  alpha,
  useTheme,
  useMediaQuery
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  ContentCopy as CopyIcon,
  LocationOn as LocationIcon,
  Schedule as ScheduleIcon,
  People as PeopleIcon,
  CheckCircle as CheckCircleIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { Activity } from '../../types/activity';
import { Child } from '../../types/child';
import { format } from 'date-fns';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatTime } from '../../utils/activityStatusUtils';

interface ActivityCardProps {
  activity: Activity;
  children: Child[];
  onEdit: (activity: Activity) => void;
  onDelete: (id: string) => void;
  onCopy: (activity: Activity) => void;
  onClick?: (activity: Activity) => void;
  isSelected?: boolean;
  onSelect?: (id: string) => void;
  batchMode?: boolean;
  compact?: boolean;
}

const ActivityCard: React.FC<ActivityCardProps> = memo(({
  activity,
  children,
  onEdit,
  onDelete,
  onCopy,
  onClick,
  isSelected = false,
  onSelect,
  batchMode = false,
  compact = false
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const { t } = useLanguage();

  // Get child names for display
  const childNames = React.useMemo(() => {
    if (activity.children && activity.children.length > 0) {
      return activity.children
        .map(childId => children.find(c => c.id === childId)?.name)
        .filter(Boolean)
        .join(', ');
    }
    if (activity.childId) {
      const child = children.find(c => c.id === activity.childId);
      return child?.name || 'Unknown';
    }
    return 'No child assigned';
  }, [activity.children, activity.childId, children]);

  // Get child colors for display
  const childColors = React.useMemo(() => {
    if (activity.children && activity.children.length > 0) {
      return activity.children
        .map(childId => children.find(c => c.id === childId)?.colorCode)
        .filter(Boolean) as string[];
    }
    if (activity.childId) {
      const child = children.find(c => c.id === activity.childId);
      return child?.colorCode ? [child.colorCode] : [];
    }
    return [];
  }, [activity.children, activity.childId, children]);

  const activityColor = activity.color || activity.colorCode || '#1976d2';
  const isDark = theme.palette.mode === 'dark';

  // Format recurrence pattern for display
  const recurrenceLabel = React.useMemo(() => {
    if (!activity.isRecurring || !activity.recurrence) return t('activityCard.recurring');
    const { pattern, days } = activity.recurrence;
    if (!pattern) return t('activityCard.recurring');
    if (pattern === 'daily') return 'Daily';
    if (pattern === 'weekly' && Array.isArray(days)) {
      const validDays = days.filter(d => typeof d === 'string' && d !== 'recurrenceDays');
      const SHORT: Record<string, string> = {
        sunday: 'Sun', monday: 'Mon', tuesday: 'Tue',
        wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat',
      };
      return validDays.length > 0
        ? `Weekly (${validDays.map(d => SHORT[d.toLowerCase()] ?? d.slice(0, 3)).join(', ')})`
        : 'Weekly';
    }
    if (pattern === 'monthly') return 'Monthly';
    return t('activityCard.recurring');
  }, [activity.isRecurring, activity.recurrence, t]);

  // Format date and time
  let formattedDate: string;
  if (!activity.date) {
    formattedDate = t('activityCard.noDate');
  } else {
    try {
      const datePart = activity.date.includes('T') ? activity.date.split('T')[0] : activity.date;
      const parsed = new Date(datePart + 'T00:00:00');
      formattedDate = isNaN(parsed.getTime())
        ? datePart
        : format(parsed, isMobile ? 'MMM d' : 'MMM d, yyyy');
    } catch {
      formattedDate = activity.date;
    }
  }

  const timeRange = activity.startTime && activity.endTime
    ? `${formatTime(activity.startTime)} - ${formatTime(activity.endTime)}`
    : activity.startTime ? formatTime(activity.startTime) : t('activityCard.noTime');

  const handleCardClick = () => {
    if (batchMode && onSelect) {
      onSelect(activity.id || '');
    } else if (onClick) {
      onClick(activity);
    }
  };

  // Determine attribution label: prefer sharedBy (email) for display
  const attributionLabel = activity.isShared && activity.sharedBy
    ? `${t('activityCard.sharedBy')} ${activity.sharedBy}`
    : null;

  return (
    <Card
      onClick={handleCardClick}
      sx={{
        mb: compact ? 0.5 : 1,
        cursor: onClick || (batchMode && onSelect) ? 'pointer' : 'default',
        transition: 'all 0.2s ease-in-out',
        border: isSelected
          ? `2px solid ${theme.palette.primary.main}`
          : `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
        backgroundColor: isSelected
          ? alpha(theme.palette.primary.main, 0.1)
          : isDark ? '#1e1e1e' : '#ffffff',
        boxShadow: isSelected
          ? `0 2px 8px ${alpha(theme.palette.primary.main, 0.2)}`
          : '0 1px 3px rgba(0,0,0,0.08)',
        '&:hover': {
          boxShadow: `0 2px 8px ${alpha(activityColor, 0.25)}`,
          borderColor: activityColor,
          '& .activity-color-bar': {
            height: 6,
          }
        },
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '6px'
      }}
    >
      {/* Color indicator bar */}
      <Box
        className="activity-color-bar"
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          backgroundColor: activityColor,
          borderRadius: '6px 6px 0 0',
          transition: 'all 0.2s ease-in-out',
          zIndex: 1,
        }}
      />

      <CardContent sx={{ pt: 2, pb: compact ? 1 : 1.5, px: compact ? 1 : 1.5 }}>
        {/* Header with title and status */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
          <Typography
            variant={compact ? 'subtitle1' : 'h6'}
            sx={{
              fontWeight: 600,
              color: isDark ? '#ffffff' : '#1a1a1a',
              flex: 1,
              mr: 1,
              lineHeight: 1.3,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}
          >
            {activity.title}
          </Typography>

          {activity.status === 'confirmed' && (
            <Chip
              icon={<CheckCircleIcon sx={{ fontSize: 16 }} />}
              label={compact ? '' : t('activityCard.confirmed')}
              size="small"
              color="success"
              sx={{ height: 24, fontSize: '0.7rem' }}
            />
          )}
        </Box>

        {/* Child info with avatars */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
          <PeopleIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
            {childColors.slice(0, 3).map((color, idx) => (
              <Avatar
                key={idx}
                sx={{
                  width: 20,
                  height: 20,
                  bgcolor: color,
                  fontSize: '0.7rem',
                  border: `1px solid ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.8)'}`
                }}
              >
                {childNames.split(',')[idx]?.charAt(0).toUpperCase() || '?'}
              </Avatar>
            ))}
            {childColors.length > 3 && (
              <Chip
                label={`+${childColors.length - 3}`}
                size="small"
                sx={{ height: 20, fontSize: '0.65rem', minWidth: 24 }}
              />
            )}
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', ml: 0.5 }}>
            {childNames}
          </Typography>
        </Box>

        {/* Date and time */}
        <Box sx={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: 1.5, mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <ScheduleIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
              {formattedDate}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <ScheduleIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {timeRange}
            </Typography>
          </Box>
        </Box>

        {/* Location */}
        {activity.location && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
            <LocationIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
            <Typography
              component="a"
              href={/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)
                ? `https://maps.apple.com/?q=${encodeURIComponent(activity.location)}`
                : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activity.location)}`}
              target="_blank"
              rel="noopener noreferrer"
              variant="body2"
              sx={{
                color: 'text.secondary',
                textDecoration: 'none',
                display: '-webkit-box',
                WebkitLineClamp: 1,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                '&:hover': { textDecoration: 'underline' },
              }}
            >
              {activity.location}
            </Typography>
          </Box>
        )}

        {/* Recurring indicator */}
        {activity.isRecurring && (
          <Chip
            label={recurrenceLabel}
            size="small"
            sx={{
              height: 20,
              fontSize: '0.65rem',
              bgcolor: alpha(activityColor, 0.2),
              color: activityColor,
              border: `1px solid ${alpha(activityColor, 0.3)}`
            }}
          />
        )}

        {/* Shared activity attribution chip */}
        {attributionLabel && (
          <Box sx={{ mt: 1 }}>
            <Chip
              label={attributionLabel}
              size="small"
              icon={<PersonIcon sx={{ fontSize: '14px !important' }} />}
              sx={{
                height: 22,
                fontSize: '0.65rem',
                bgcolor: alpha('#8B5CF6', 0.15),
                color: '#8B5CF6',
                border: `1px solid ${alpha('#8B5CF6', 0.3)}`,
                '& .MuiChip-icon': { color: '#8B5CF6' },
              }}
            />
          </Box>
        )}
      </CardContent>

      {/* Actions */}
      {!batchMode && (
        <CardActions sx={{ px: compact ? 1.5 : 2, pb: compact ? 1 : 1.5, pt: 0, justifyContent: 'flex-end' }}>
          <Tooltip title={t('activityCard.copy')}>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onCopy(activity);
              }}
              sx={{ color: 'text.secondary' }}
            >
              <CopyIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('activityCard.edit')}>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(activity);
              }}
              sx={{ color: 'text.secondary' }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('activityCard.delete')}>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(activity.id || '');
              }}
              sx={{ color: 'error.main' }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </CardActions>
      )}
    </Card>
  );
});

ActivityCard.displayName = 'ActivityCard';

export default ActivityCard;
