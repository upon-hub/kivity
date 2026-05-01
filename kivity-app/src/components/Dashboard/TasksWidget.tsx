import React, { useMemo } from 'react';
import { Box, Paper, Typography, useTheme, alpha, IconButton, Chip, LinearProgress } from '@mui/material';
import { CheckCircleOutline, FormatListBulleted } from '@mui/icons-material';
import { Task } from '../../types/task';
import { Link } from 'react-router-dom';

interface TasksWidgetProps {
    tasks: Task[];
    t: (key: string) => string;
}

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

const PRIORITY_COLORS: Record<string, string> = {
    high: '#EF4444',
    medium: '#F59E0B',
    low: '#10B981',
};

export const TasksWidget: React.FC<TasksWidgetProps> = ({ tasks, t }) => {
    const theme = useTheme();
    const isDarkMode = theme.palette.mode === 'dark';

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

    const total = tasks.length;
    const completed = tasks.filter(task => task.isCompleted).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    return (
        <Paper
            elevation={0}
            sx={{
                p: { xs: 2, sm: 3 },
                borderRadius: '16px',
                height: '100%',
                background: isDarkMode
                    ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)'
                    : 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(245, 245, 245, 0.8) 100%)',
                border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'}`,
                backdropFilter: 'blur(30px)',
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Typography variant="h6" sx={{
                        fontWeight: 700,
                        fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                        background: isDarkMode
                            ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
                            : 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 50%, #A78BFA 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                    }}>
                        TASKS · TODAY
                    </Typography>
                    {total > 0 && (
                        <Chip
                            label={`${completed}/${total}`}
                            size="small"
                            sx={{
                                fontWeight: 700,
                                fontSize: '0.7rem',
                                height: 22,
                                bgcolor: pct === 100
                                    ? alpha('#10B981', 0.15)
                                    : alpha('#6366F1', 0.12),
                                color: pct === 100 ? '#10B981' : '#6366F1',
                                border: `1px solid ${pct === 100 ? alpha('#10B981', 0.3) : alpha('#6366F1', 0.25)}`,
                            }}
                        />
                    )}
                </Box>
                <IconButton component={Link} to="/tasks" size="small" sx={{ bgcolor: alpha('#6366F1', 0.1) }}>
                    <FormatListBulleted fontSize="small" sx={{ color: '#6366F1' }} />
                </IconButton>
            </Box>

            {displayTasks.length > 0 ? (
                <>
                    <Box sx={{ flex: 1, overflow: 'auto', maxHeight: { xs: 220, sm: 300 }, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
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
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 1.5,
                                        px: 1.5,
                                        py: 1,
                                        borderRadius: '12px',
                                        bgcolor: task.isCompleted
                                            ? 'transparent'
                                            : isDarkMode ? alpha(priorityColor, 0.05) : alpha(priorityColor, 0.04),
                                        border: `1px solid ${task.isCompleted ? 'transparent' : alpha(priorityColor, 0.15)}`,
                                        opacity: task.isCompleted ? 0.5 : 1,
                                        transition: 'transform 0.2s',
                                        '&:hover': {
                                            transform: 'translateX(4px)',
                                            cursor: 'pointer',
                                        },
                                    }}
                                >
                                    <Box
                                        sx={{
                                            width: 8,
                                            height: 8,
                                            borderRadius: '50%',
                                            flexShrink: 0,
                                            bgcolor: task.isCompleted
                                                ? alpha(theme.palette.text.secondary, 0.3)
                                                : priorityColor,
                                        }}
                                    />
                                    <Typography
                                        variant="subtitle2"
                                        sx={{
                                            flex: 1,
                                            minWidth: 0,
                                            fontWeight: task.isCompleted ? 400 : 600,
                                            textDecoration: task.isCompleted ? 'line-through' : 'none',
                                            color: task.isCompleted ? 'text.secondary' : 'text.primary',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap',
                                        }}
                                    >
                                        {task.title}
                                    </Typography>
                                    {dueDateLabel && (
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                flexShrink: 0,
                                                color: isOverdue ? '#EF4444' : 'text.secondary',
                                                fontWeight: isOverdue ? 600 : 400,
                                            }}
                                        >
                                            {dueDateLabel}
                                        </Typography>
                                    )}
                                </Box>
                            );
                        })}
                    </Box>

                    {total > 0 && (
                        <Box sx={{ mt: 2 }}>
                            <LinearProgress
                                variant="determinate"
                                value={pct}
                                sx={{
                                    height: 6,
                                    borderRadius: 3,
                                    bgcolor: isDarkMode ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)',
                                    '& .MuiLinearProgress-bar': {
                                        borderRadius: 3,
                                        background: pct === 100
                                            ? 'linear-gradient(90deg, #10B981, #34D399)'
                                            : 'linear-gradient(90deg, #6366F1, #8B5CF6)',
                                    },
                                }}
                            />
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                {pct}% complete
                            </Typography>
                        </Box>
                    )}
                </>
            ) : (
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        py: 4,
                        textAlign: 'center',
                    }}
                >
                    <Box
                        sx={{
                            width: 60,
                            height: 60,
                            borderRadius: '50%',
                            bgcolor: alpha('#10B981', 0.1),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            mb: 2,
                            color: '#10B981',
                            border: `1px solid ${alpha('#10B981', 0.2)}`,
                        }}
                    >
                        <CheckCircleOutline fontSize="large" />
                    </Box>
                    <Typography variant="body1" sx={{ fontWeight: 600, mb: 0.5 }}>
                        All tasks complete
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Nothing pending right now
                    </Typography>
                </Box>
            )}
        </Paper>
    );
};
