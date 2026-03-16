import React, { memo } from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Box,
  IconButton,
  Avatar,
  Chip,
  Tooltip,
  alpha,
  useTheme,
  useMediaQuery
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  School as SchoolIcon,
  Cake as CakeIcon,
  Favorite as FavoriteIcon
} from '@mui/icons-material';
import { Child } from '../../types/child';
import { useLanguage } from '../../contexts/LanguageContext';

interface ChildCardProps {
  child: Child;
  activityCount?: number;
  onEdit: (child: Child) => void;
  onDelete: (id: string) => void;
  onClick?: (child: Child) => void;
  compact?: boolean;
}

const ChildCard: React.FC<ChildCardProps> = memo(({
  child,
  activityCount = 0,
  onEdit,
  onDelete,
  onClick,
  compact = false
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDark = theme.palette.mode === 'dark';
  const color = child.colorCode || child.color || '#3f51b5';
  const { t } = useLanguage();

  const handleCardClick = () => {
    if (onClick) {
      onClick(child);
    }
  };

  return (
    <Card
      onClick={handleCardClick}
      sx={{
        mb: compact ? 0.5 : 1,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s ease-in-out',
        border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
        backgroundColor: isDark ? '#1e1e1e' : '#ffffff',
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        borderRadius: '6px',
        '&:hover': {
          boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
          borderColor: color
        },
        position: 'relative',
        overflow: 'visible'
      }}
    >
      {/* Color indicator bar */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          backgroundColor: color,
          borderRadius: '6px 6px 0 0'
        }}
      />

      <CardContent sx={{ pt: 3, pb: compact ? 1.5 : 2, px: compact ? 1.5 : 2 }}>
        {/* Header with avatar and name */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Avatar
            sx={{
              width: compact ? 48 : 64,
              height: compact ? 48 : 64,
              bgcolor: color,
              fontSize: compact ? '1.5rem' : '2rem',
              fontWeight: 600,
              boxShadow: `0 4px 12px ${alpha(color, 0.4)}`
            }}
          >
            {child.name.charAt(0).toUpperCase()}
          </Avatar>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant={compact ? 'h6' : 'h5'}
              sx={{
                fontWeight: 600,
                color: isDark ? '#ffffff' : '#1a1a1a',
                mb: 0.5,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {child.name}
            </Typography>

            {typeof child.age === 'number' && child.age > 0 && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <CakeIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {child.age} {child.age === 1 ? t('childCard.year') : t('childCard.years')} {t('childCard.old')}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>

        {/* Details grid */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {child.school && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <SchoolIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {child.school}
                {child.grade && ` • ${t('childCard.grade')} ${child.grade}`}
              </Typography>
            </Box>
          )}

          {child.gender && child.gender !== 'other' && (
            <Chip
              label={child.gender.charAt(0).toUpperCase() + child.gender.slice(1)}
              size="small"
              sx={{
                height: 24,
                fontSize: '0.75rem',
                width: 'fit-content',
                bgcolor: alpha(color, 0.1),
                color: color
              }}
            />
          )}

          {child.interests && child.interests.length > 0 && (
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5, mt: 0.5 }}>
              <FavoriteIcon sx={{ fontSize: 16, color: 'text.secondary', mt: 0.5 }} />
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, flex: 1 }}>
                {child.interests.slice(0, 3).map((interest, idx) => (
                  <Chip
                    key={idx}
                    label={interest}
                    size="small"
                    sx={{
                      height: 22,
                      fontSize: '0.65rem',
                      bgcolor: alpha(color, 0.1),
                      color: isDark ? '#ffffff' : '#333333'
                    }}
                  />
                ))}
                {child.interests.length > 3 && (
                  <Chip
                    label={`+${child.interests.length - 3}`}
                    size="small"
                    sx={{
                      height: 22,
                      fontSize: '0.65rem',
                      bgcolor: alpha(color, 0.1),
                      color: isDark ? '#ffffff' : '#333333'
                    }}
                  />
                )}
              </Box>
            </Box>
          )}

          {activityCount > 0 && (
            <Chip
              icon={<FavoriteIcon sx={{ fontSize: 14 }} />}
              label={`${activityCount} ${activityCount === 1 ? t('childCard.activity') : t('childCard.activities')}`}
              size="small"
              sx={{
                height: 24,
                fontSize: '0.75rem',
                width: 'fit-content',
                bgcolor: alpha(color, 0.15),
                color: color,
                fontWeight: 500
              }}
            />
          )}
        </Box>
      </CardContent>

      {/* Actions */}
      <CardActions sx={{ px: compact ? 1.5 : 2, pb: compact ? 1 : 1.5, pt: 0, justifyContent: 'flex-end' }}>
        <Tooltip title={t('childCard.edit')}>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(child);
            }}
            sx={{ color: 'text.secondary' }}
          >
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title={t('childCard.delete')}>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(child.id || '');
            }}
            sx={{ color: 'error.main' }}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </CardActions>
    </Card>
  );
});

ChildCard.displayName = 'ChildCard';

export default ChildCard;
