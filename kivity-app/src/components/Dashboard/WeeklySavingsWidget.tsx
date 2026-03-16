import React from 'react';
import { Box, Typography, Card, LinearProgress, useTheme, Stack } from '@mui/material';
import { TrendingUp, TrendingDown } from '@mui/icons-material';
import { useLanguage } from '../../contexts/LanguageContext';

interface WeeklySavingsWidgetProps {
    current: number;
    target: number;
}

const WeeklySavingsWidget: React.FC<WeeklySavingsWidgetProps> = ({ current, target }) => {
    const theme = useTheme();
    const { t } = useLanguage();
    const percentage = Math.min((current / target) * 100, 100);

    return (
        <Card
            sx={{
                p: 3,
                height: '100%',
                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                color: 'white',
                position: 'relative',
                overflow: 'hidden'
            }}
        >
            {/* Decorative circle */}
            <Box
                sx={{
                    position: 'absolute',
                    top: -20,
                    right: -20,
                    width: 100,
                    height: 100,
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.1)'
                }}
            />

            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, opacity: 0.9 }}>
                {t('weeklySavings.title')}
            </Typography>

            <Typography variant="body2" sx={{ opacity: 0.7, mb: 3 }}>
                {t('weeklySavings.goal')} ${target}
            </Typography>

            <Typography variant="h3" sx={{ fontWeight: 700, mb: 2 }}>
                ${current}
            </Typography>

            <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ opacity: 0.8 }}>{t('weeklySavings.progress')}</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{Math.round(percentage)}%</Typography>
            </Box>

            <LinearProgress
                variant="determinate"
                value={percentage}
                sx={{
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    '& .MuiLinearProgress-bar': {
                        backgroundColor: theme.palette.secondary.main
                    }
                }}
            />
        </Card>
    );
};

export default WeeklySavingsWidget;
