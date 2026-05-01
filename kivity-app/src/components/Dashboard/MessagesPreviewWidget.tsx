import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Avatar,
  Button,
  Chip,
  Stack,
  Skeleton,
  Tooltip,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import Badge from '@mui/material/Badge';
import {
  Chat as ChatIcon,
  ArrowForward as ArrowForwardIcon,
} from '@mui/icons-material';
import { CoParent } from '../../types/coParent';
import { Message } from '../../types/message';

interface CoParentPreview {
  coParent: CoParent;
  lastMessage: Message | null;
}

interface MessagesPreviewWidgetProps {
  coParentPreviews: CoParentPreview[];
  messagesLoading: boolean;
  hasCoParents: boolean | null;
  pendingInvites: Array<{ id: string; [key: string]: unknown }>;
  userDisplayName: string;
  userEmail: string;
  onOpenInviteModal: () => void;
  getRelativeTime: (dateStr: string) => string;
  t: (key: string) => string;
  glassCardSx: Record<string, unknown>;
}

export const MessagesPreviewWidget: React.FC<MessagesPreviewWidgetProps> = ({
  coParentPreviews,
  messagesLoading,
  hasCoParents,
  pendingInvites,
  userDisplayName,
  userEmail,
  onOpenInviteModal,
  getRelativeTime,
  t,
  glassCardSx,
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const navigate = useNavigate();

  return (
    <Badge
      badgeContent={pendingInvites?.length ?? 0}
      color="error"
      invisible={(pendingInvites?.length ?? 0) === 0}
      sx={{
        width: '100%',
        display: 'block',
        '& .MuiBadge-badge': { fontSize: '0.7rem', fontWeight: 700, right: 8, top: 8 },
      }}
    >
      <Paper sx={{ ...glassCardSx, borderLeft: '4px solid #06B6D4' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box>
              <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: 1.5, color: '#06B6D4' }}>
                {t('nav.messages').toUpperCase()}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1, mt: -0.5 }}>
                {(pendingInvites?.length ?? 0) > 0
                  ? `${pendingInvites.length} ${pendingInvites.length > 1 ? t('dashboard.invitationsWaitingPlural') : t('dashboard.invitationsWaiting')}`
                  : coParentPreviews.length > 0
                    ? `${coParentPreviews.length} ${coParentPreviews.length > 1 ? t('dashboard.activeCoParentPlural') : t('dashboard.activeCoParent')}`
                    : t('dashboard.coParentMessaging')}
              </Typography>
            </Box>
            {pendingInvites.length > 0 && (
              <Badge badgeContent={pendingInvites.length} color="error">
                <Button
                  variant="outlined"
                  size="small"
                  color="error"
                  onClick={onOpenInviteModal}
                  sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600, fontSize: '0.72rem', py: 0.25, px: 1 }}
                >
                  {t('dashboard.invites')}
                </Button>
              </Badge>
            )}
          </Box>
          {hasCoParents && (
            <Button
              component={Link}
              to="/messages"
              endIcon={<ArrowForwardIcon />}
              size="small"
              sx={{ textTransform: 'none', fontWeight: 600, color: '#06B6D4' }}
            >
              {t('dashboard.viewAll')}
            </Button>
          )}
        </Box>

        {messagesLoading ? (
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={56} sx={{ borderRadius: '8px' }} />
            <Skeleton variant="rounded" height={56} sx={{ borderRadius: '8px' }} />
          </Stack>
        ) : hasCoParents === false ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 2, gap: 1.5 }}>
            <ChatIcon sx={{ fontSize: 40, color: alpha(theme.palette.text.secondary, 0.4) }} />
            <Typography variant="body2" color="text.secondary" textAlign="center">
              {t('dashboard.noCoParentConnected')}
            </Typography>
            <Button
              variant="outlined"
              component={Link}
              to="/co-parent"
              endIcon={<ArrowForwardIcon />}
              sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600 }}
            >
              {t('dashboard.connectCoParent')}
            </Button>
          </Box>
        ) : coParentPreviews.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
            {t('dashboard.noMessagesStart')}
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {/* CoParent sync visual */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
              <Avatar
                sx={{
                  width: 32, height: 32, fontSize: '0.8rem',
                  bgcolor: theme.palette.primary.main, fontWeight: 700,
                }}
              >
                {(userDisplayName?.charAt(0) || userEmail?.charAt(0) || 'A').toUpperCase()}
              </Avatar>
              <Box sx={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Box sx={{ width: '100%', height: 2, background: 'linear-gradient(90deg, #06B6D4, #10B981)', borderRadius: 1 }} />
                <Chip
                  label="Synced"
                  size="small"
                  sx={{
                    position: 'absolute', left: '50%', transform: 'translateX(-50%)',
                    bgcolor: '#10B981', color: '#fff', fontWeight: 700,
                    fontSize: '0.65rem', height: 20,
                    '& .MuiChip-label': { px: 1 },
                  }}
                />
              </Box>
              <Avatar
                sx={{
                  width: 32, height: 32, fontSize: '0.8rem',
                  bgcolor: '#10B981', fontWeight: 700,
                }}
              >
                {coParentPreviews[0].coParent.name.charAt(0).toUpperCase()}
              </Avatar>
            </Box>
            {coParentPreviews[0].lastMessage && (
              <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', display: 'block', mt: -0.5 }}>
                Synced {getRelativeTime(coParentPreviews[0].lastMessage.createdAt)} ago
              </Typography>
            )}
            {coParentPreviews.map(({ coParent, lastMessage }) => {
              const fullPreviewText = lastMessage ? lastMessage.content : t('dashboard.noMessages');
              return (
                <Box
                  key={coParent.userId}
                  onClick={() => navigate('/messages')}
                  sx={{
                    display: 'flex', alignItems: 'center', gap: 2,
                    p: 1.5, borderRadius: '8px',
                    bgcolor: isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                    '&:hover': {
                      bgcolor: isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                    },
                  }}
                >
                  <Avatar sx={{ bgcolor: '#06B6D4', width: 40, height: 40, flexShrink: 0 }}>
                    {coParent.name.charAt(0).toUpperCase()}
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="subtitle2" fontWeight={700} noWrap>
                      {coParent.name}
                    </Typography>
                    <Tooltip title={fullPreviewText}>
                      <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                        {fullPreviewText}
                      </Typography>
                    </Tooltip>
                  </Box>
                  {lastMessage && (
                    <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, ml: 1 }}>
                      {getRelativeTime(lastMessage.createdAt)}
                    </Typography>
                  )}
                </Box>
              );
            })}
            <Box sx={{ pt: 0.5 }}>
              <Button
                component={Link}
                to="/messages"
                endIcon={<ArrowForwardIcon />}
                size="small"
                sx={{ textTransform: 'none', fontWeight: 600, color: '#06B6D4', p: 0 }}
              >
                {t('dashboard.viewAllMessages')}
              </Button>
            </Box>
          </Stack>
        )}
      </Paper>
    </Badge>
  );
};
