import React, { useState, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Avatar,
  Tabs,
  Tab,
  Chip,
  LinearProgress,
  IconButton,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CheckCircleOutline, FormatListBulleted } from '@mui/icons-material';
import { Task } from '../../types/task';
import { Chore } from '../../types/chore';
import { Child } from '../../types/child';
import { Link } from 'react-router-dom';

interface TodoSummaryWidgetProps {
  tasks: Task[];
  chores: Chore[];
  childrenList: Child[];
  t: (key: string) => string;
}

const PRIORITY_COLORS: Record<string, string> = {
  high: '#EF4444',
  medium: '#F59E0B',
  low: '#10B981',
};

const getDueDateLabel = (dueDate: string | undefined): string | null => {
  if (!dueDate) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(dueDate);
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const diffDays = Math.round((dueDay.getTime() - today.getTime()) / 86400000);

  if (diffDays < 0) return 'Overdue';
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays < 7) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[dueDay.getDay()];
  }
  const weeks = Math.ceil(diffDays / 7);
  return weeks === 1 ? 'Next wk' : `${weeks} wk`;
};

export const TodoSummaryWidget: React.FC<TodoSummaryWidgetProps> = ({
  tasks,
  chores,
  childrenList,
  t,
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const [activeTab, setActiveTab] = useState(0);

  // Tasks data
  const displayTasks = useMemo(() => {
    const incomplete = tasks
      .filter(task => !task.isCompleted)
      .sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
    const complete = tasks.filter(task => task.isCompleted);
    return [...incomplete, ...complete].slice(0, 5);
  }, [tasks]);

  const tasksTotal = tasks.length;
  const tasksCompleted = tasks.filter(t => t.isCompleted).length;
  const tasksPct = tasksTotal > 0 ? Math.round((tasksCompleted / tasksTotal) * 100) : 0;

  // Chores data
  const pendingChores = useMemo(() => {
    return chores
      .filter(chore => !chore.isCompleted)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [chores]);

  const totalPendingChores = chores.filter(c => !c.isCompleted).length;

  const getChildForChore = (chore: Chore) => {
    const childrenIds = chore.children;
    if (childrenIds && childrenIds.length > 0) {
      return childrenList.find(c => c.id === childrenIds[0]);
    }
    if (chore.childId) {
      return childrenList.find(c => c.id === chore.childId);
    }
    return null;
  };

  // Combined progress
  const totalItems = tasksTotal + chores.length;
  const totalCompleted = tasksCompleted + chores.filter(c => c.isCompleted).length;
  const combinedPct = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 0;

  const tabColor = activeTab === 0 ? '#6366F1' : '#F59E0B';

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: '16px',
        height: '100%',
        background: isDarkMode
          ? 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)'
          : 'linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(245,245,245,0.8) 100%)',
        border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
        backdropFilter: 'blur(30px)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Tab header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          sx={{
            minHeight: 32,
            '& .MuiTab-root': {
              minHeight: 32,
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.8rem',
              py: 0,
              px: 1,
              minWidth: 0,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
            },
            '& .MuiTabs-indicator': {
              backgroundColor: tabColor,
              height: 2,
            },
          }}
        >
          <Tab
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <span>Tasks</span>
                {tasksTotal > 0 && (
                  <Chip
                    label={`${tasksCompleted}/${tasksTotal}`}
                    size="small"
                    sx={{
                      fontWeight: 700, fontSize: '0.65rem', height: 18,
                      bgcolor: tasksPct === 100 ? alpha('#10B981', 0.15) : alpha('#6366F1', 0.12),
                      color: tasksPct === 100 ? '#10B981' : '#6366F1',
                    }}
                  />
                )}
              </Box>
            }
          />
          <Tab
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <span>Chores</span>
                {totalPendingChores > 0 && (
                  <Chip
                    label={totalPendingChores}
                    size="small"
                    sx={{
                      fontWeight: 700, fontSize: '0.65rem', height: 18,
                      bgcolor: alpha('#F59E0B', 0.12),
                      color: '#F59E0B',
                    }}
                  />
                )}
              </Box>
            }
          />
        </Tabs>
        <IconButton
          component={Link}
          to={activeTab === 0 ? '/tasks' : '/chores'}
          size="small"
          sx={{ bgcolor: alpha(tabColor, 0.1) }}
        >
          <FormatListBulleted fontSize="small" sx={{ color: tabColor }} />
        </IconButton>
      </Box>

      {/* Content area */}
      <Box sx={{ flex: 1, overflow: 'auto', maxHeight: 300 }}>
        {activeTab === 0 ? (
          /* Tasks tab */
          displayTasks.length > 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              {displayTasks.map(task => {
                const priorityColor = PRIORITY_COLORS[task.priority] || '#6366F1';
                const dueDateLabel = getDueDateLabel(task.dueDate);
                const isOverdue = dueDateLabel === 'Overdue';

                return (
                  <Box
                    key={task.id}
                    component={Link}
                    to="/tasks"
                    style={{ textDecoration: 'none', color: 'inherit' }}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 1.5,
                      px: 1.5, py: 1, borderRadius: '12px',
                      bgcolor: task.isCompleted ? 'transparent' : isDarkMode ? alpha(priorityColor, 0.05) : alpha(priorityColor, 0.04),
                      border: `1px solid ${task.isCompleted ? 'transparent' : alpha(priorityColor, 0.15)}`,
                      opacity: task.isCompleted ? 0.5 : 1,
                      transition: 'transform 0.2s',
                      '&:hover': { transform: 'translateX(4px)', cursor: 'pointer' },
                    }}
                  >
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, bgcolor: task.isCompleted ? alpha(theme.palette.text.secondary, 0.3) : priorityColor }} />
                    <Typography
                      variant="subtitle2"
                      sx={{
                        flex: 1, minWidth: 0, fontWeight: task.isCompleted ? 400 : 600,
                        textDecoration: task.isCompleted ? 'line-through' : 'none',
                        color: task.isCompleted ? 'text.secondary' : 'text.primary',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}
                    >
                      {task.title}
                    </Typography>
                    {dueDateLabel && (
                      <Typography variant="caption" sx={{ flexShrink: 0, color: isOverdue ? '#EF4444' : 'text.secondary', fontWeight: isOverdue ? 600 : 400 }}>
                        {dueDateLabel}
                      </Typography>
                    )}
                  </Box>
                );
              })}
            </Box>
          ) : (
            <EmptyState icon={<CheckCircleOutline fontSize="large" />} title="All tasks complete" subtitle="Nothing pending right now" color="#10B981" />
          )
        ) : (
          /* Chores tab */
          pendingChores.length > 0 ? (
            <>
              <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                {totalPendingChores} {totalPendingChores === 1 ? t('choresWidget.taskPending') : t('choresWidget.tasksPending')}
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {pendingChores.map(chore => {
                  const assignedChild = getChildForChore(chore);
                  const color = chore.colorCode || assignedChild?.colorCode || '#06B6D4';
                  return (
                    <Box
                      key={chore.id}
                      component={Link}
                      to="/chores"
                      style={{ textDecoration: 'none', color: 'inherit' }}
                      sx={{
                        display: 'flex', alignItems: 'center', gap: 2,
                        p: 1.5, borderRadius: '16px',
                        bgcolor: alpha(color, 0.05),
                        border: `1px solid ${alpha(color, 0.2)}`,
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'translateX(4px)', cursor: 'pointer' },
                      }}
                    >
                      {assignedChild ? (
                        <Avatar sx={{ bgcolor: color, width: 36, height: 36, fontSize: '0.9rem' }}>
                          {assignedChild.name.charAt(0)}
                        </Avatar>
                      ) : (
                        <Avatar sx={{ bgcolor: color, width: 36, height: 36 }}>🧹</Avatar>
                      )}
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="subtitle2" fontWeight="bold" noWrap>{chore.title}</Typography>
                        <Typography variant="caption" color="text.secondary" noWrap>
                          {t('choresWidget.points')} {chore.points} • {chore.frequency}
                        </Typography>
                      </Box>
                      <CheckCircleOutline sx={{ color: alpha(color, 0.5) }} />
                    </Box>
                  );
                })}
              </Box>
            </>
          ) : (
            <EmptyState
              icon={<CheckCircleOutline fontSize="large" />}
              title={t('choresWidget.allCaughtUp')}
              subtitle={t('choresWidget.noPendingChores')}
              color="#10B981"
            />
          )
        )}
      </Box>

      {/* Combined progress bar */}
      {totalItems > 0 && (
        <Box sx={{ mt: 2 }}>
          <LinearProgress
            variant="determinate"
            value={combinedPct}
            sx={{
              height: 5,
              borderRadius: 3,
              bgcolor: isDarkMode ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)',
              '& .MuiLinearProgress-bar': {
                borderRadius: 3,
                background: combinedPct === 100
                  ? 'linear-gradient(90deg, #10B981, #34D399)'
                  : `linear-gradient(90deg, ${tabColor}, ${alpha(tabColor, 0.6)})`,
              },
            }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25, display: 'block', fontSize: '0.7rem' }}>
            {combinedPct}% complete ({totalCompleted}/{totalItems})
          </Typography>
        </Box>
      )}
    </Paper>
  );
};

// Internal empty state helper
const EmptyState: React.FC<{ icon: React.ReactNode; title: string; subtitle: string; color: string }> = ({ icon, title, subtitle, color }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 3, textAlign: 'center' }}>
    <Box
      sx={{
        width: 52, height: 52, borderRadius: '50%',
        bgcolor: `${color}1A`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        mb: 1.5, color,
        border: `1px solid ${color}33`,
      }}
    >
      {icon}
    </Box>
    <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.25 }}>{title}</Typography>
    <Typography variant="caption" color="text.secondary">{subtitle}</Typography>
  </Box>
);
