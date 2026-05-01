import React, { useMemo } from 'react';
import { Box, Paper, Typography, Avatar, useTheme, alpha, IconButton, Chip } from '@mui/material';
import { CheckCircleOutline, FormatListBulleted } from '@mui/icons-material';
import { Chore } from '../../types/chore';
import { Child } from '../../types/child';
import { Link } from 'react-router-dom';

interface ChoresWidgetProps {
    chores: Chore[];
    childrenList: Child[];
    t: (key: string) => string;
}

export const ChoresWidget: React.FC<ChoresWidgetProps> = ({ chores, childrenList, t }) => {
    const theme = useTheme();
    const isDarkMode = theme.palette.mode === 'dark';

    // Compute pending chores to display, limiting to 5
    const pendingChores = useMemo(() => {
        return chores
            .filter((chore) => !chore.isCompleted)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 5);
    }, [chores]);

    // Total chores needed attention
    const totalPending = chores.filter(c => !c.isCompleted).length;

    const getChildForChore = (chore: Chore) => {
        const childrenIds = chore.children;
        if (childrenIds && childrenIds.length > 0) {
            return childrenList.find(c => c.id === childrenIds[0]);
        }
        // Fallback for older data format
        if (chore.childId) {
            return childrenList.find(c => c.id === chore.childId);
        }
        return null;
    };

    return (
        <Paper
            elevation={0}
            sx={{
                p: { xs: 2, sm: 3 },
                borderRadius: '16px',
                background: isDarkMode
                    ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)'
                    : 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(245, 245, 245, 0.8) 100%)',
                border: `1px solid ${isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)'}`,
                backdropFilter: 'blur(30px)',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                    background: isDarkMode
                        ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
                        : 'linear-gradient(135deg, #F59E0B 0%, #EA580C 50%, #D97706 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                }}>
                    <span style={{ WebkitTextFillColor: 'initial' }}>🧹</span> {t('choresWidget.title')}
                </Typography>
                <IconButton component={Link} to="/chores" size="small" sx={{ bgcolor: alpha('#F59E0B', 0.1) }}>
                    <FormatListBulleted fontSize="small" sx={{ color: '#F59E0B' }} />
                </IconButton>
            </Box>

            {pendingChores.length > 0 ? (
                <>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                        {totalPending} {totalPending === 1 ? t('choresWidget.taskPending') : t('choresWidget.tasksPending')}
                    </Typography>
                    <Box sx={{ flex: 1, overflow: 'auto', maxHeight: { xs: 220, sm: 300 }, display: 'flex', flexDirection: 'column', gap: 1 }}>
                        {pendingChores.map(chore => {
                            const assignedChild = getChildForChore(chore);
                            const color = chore.colorCode || assignedChild?.colorCode || '#06B6D4';

                            return (
                                <Box
                                    key={chore.id}
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 2,
                                        p: 1.5,
                                        borderRadius: '16px',
                                        bgcolor: isDarkMode ? alpha(color, 0.05) : alpha(color, 0.05),
                                        border: `1px solid ${alpha(color, 0.2)}`,
                                        transition: 'transform 0.2s',
                                        '&:hover': {
                                            transform: 'translateX(4px)',
                                            cursor: 'pointer'
                                        }
                                    }}
                                    component={Link}
                                    to="/chores"
                                    style={{ textDecoration: 'none', color: 'inherit' }}
                                >
                                    {assignedChild ? (
                                        <Avatar sx={{ bgcolor: color, width: 36, height: 36, fontSize: '0.9rem' }}>
                                            {assignedChild.name.charAt(0)}
                                        </Avatar>
                                    ) : (
                                        <Avatar sx={{ bgcolor: color, width: 36, height: 36 }}>🧹</Avatar>
                                    )}
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography variant="subtitle2" fontWeight="bold" noWrap>
                                            {chore.title}
                                        </Typography>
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
                <Box
                    sx={{
                        flex: 1,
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
                            bgcolor: isDarkMode ? alpha('#10B981', 0.1) : alpha('#10B981', 0.1),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            mb: 2,
                            fontSize: '1.5rem',
                            color: '#10B981',
                            border: `1px solid ${alpha('#10B981', 0.2)}`
                        }}
                    >
                        <CheckCircleOutline fontSize="large" />
                    </Box>
                    <Typography variant="body1" sx={{ fontWeight: 600, mb: 0.5 }}>
                        {t('choresWidget.allCaughtUp')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {t('choresWidget.noPendingChores')}
                    </Typography>
                </Box>
            )}
        </Paper>
    );
};
