import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  SpeedDial,
  SpeedDialAction,
  SpeedDialIcon,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  Event as EventIcon,
  Assignment as TaskIcon,
  CleaningServices as ChoreIcon,
  Chat as ChatIcon,
} from '@mui/icons-material';
import { useLanguage } from '../../contexts/LanguageContext';

export const DashboardQuickFab: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const actions = [
    { icon: <EventIcon />, name: t('dashboard.quickAddActivity') || 'Add Activity', path: '/activities?action=add' },
    { icon: <TaskIcon />, name: t('dashboard.quickAddTask') || 'Add Task', path: '/tasks?action=add' },
    { icon: <ChoreIcon />, name: t('dashboard.quickAddChore') || 'Add Chore', path: '/chores?action=add' },
    { icon: <ChatIcon />, name: t('dashboard.quickAddMessage') || 'Message', path: '/messages?action=add' },
  ];

  return (
    <SpeedDial
      ariaLabel="Quick actions"
      sx={{
        position: 'fixed',
        bottom: { xs: 72, sm: 24 },
        right: { xs: 16, sm: 24 },
        '& .MuiSpeedDial-fab': {
          background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, #8B5CF6 100%)`,
          '&:hover': {
            background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, #7C3AED 100%)`,
          },
        },
      }}
      icon={<SpeedDialIcon openIcon={<AddIcon />} />}
    >
      {actions.map((action) => (
        <SpeedDialAction
          key={action.name}
          icon={action.icon}
          tooltipTitle={action.name}
          onClick={() => navigate(action.path)}
          sx={{
            '& .MuiSpeedDialAction-staticTooltipLabel': {
              whiteSpace: 'nowrap',
              fontWeight: 600,
            },
          }}
        />
      ))}
    </SpeedDial>
  );
};
