import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Avatar,
  Chip,
  Typography,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemAvatar
} from '@mui/material';
import {
  AccessTime as TimeIcon,
  LocationOn as LocationIcon
} from '@mui/icons-material';
import { getActivityStatus, formatTime } from '../../utils/activityStatusUtils';

interface Activity {
  title: string;
  startTime: string;
  endTime: string;
  location?: string;
  childName: string;
  childColor: string;
  status?: string;
  date?: string;
  assignedParentId?: string;
  assignedParentName?: string;
}

interface ActivityCardProps {
  activity: Activity;
  isDarkMode: boolean;
  t: (key: string) => string;
}

export const ActivityCard = React.memo<ActivityCardProps>(({ activity, isDarkMode, t }) => {
  const navigate = useNavigate();
  const status = getActivityStatus(activity, t);

  const handleClick = () => {
    navigate('/activities');
  };

  return (
    <ListItem
      button
      onClick={handleClick}
      sx={{
        borderRadius: '12px',
        mb: 1,
        backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        '&:hover': {
          backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
          transform: 'translateX(4px)',
        },
      }}
    >
      <ListItemAvatar>
        <Avatar sx={{ backgroundColor: activity.childColor, width: 36, height: 36, boxShadow: 1 }}>
          {activity.childName.charAt(0)}
        </Avatar>
      </ListItemAvatar>
      <ListItemText
        primary={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {activity.title}
            </Typography>
            <Chip
              size="small"
              label={status.label}
              color={status.color}
              variant={status.variant}
              icon={status.icon}
              sx={{ height: 20, fontSize: '0.7rem' }}
            />
          </Box>
        }
        secondary={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 0.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <TimeIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                {formatTime(activity.startTime)} - {formatTime(activity.endTime)}
              </Typography>
            </Box>
            {activity.location && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <LocationIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                <Typography
                  component="a"
                  href={/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)
                    ? `https://maps.apple.com/?q=${encodeURIComponent(activity.location)}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activity.location)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="caption"
                  sx={{ color: 'text.secondary', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                >
                  {activity.location}
                </Typography>
              </Box>
            )}
            {activity.assignedParentName && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 1 }}>
                <Avatar sx={{ width: 14, height: 14, bgcolor: '#8B5CF6', fontSize: '10px' }}>
                  {activity.assignedParentName.charAt(0)}
                </Avatar>
                <Typography variant="caption" color="text.secondary">
                  {activity.assignedParentName}
                </Typography>
              </Box>
            )}
          </Box>
        }
      />
    </ListItem>
  );
});