import React, { useEffect, useState } from 'react';
import {
    Box,
    Typography,
    Grid,
    Paper,
    Card,
    CardContent,
    LinearProgress
} from '@mui/material';
import {
    People as PeopleIcon,
    Storage as StorageIcon,
    TrendingUp as TrendingIcon,
    Warning as WarningIcon
} from '@mui/icons-material';
import api from '../../services/api';

interface DashboardStats {
    totalUsers: number;
    totalActivities: number;
    systemHealth: string;
    storageUsed: string;
}

const AdminDashboard: React.FC = () => {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                // Mocking for now as we haven't built a specific stats endpoint yet,
                // or we could derive from existing list endpoints.
                // In a real app, this would come from /api/admin/stats
                setStats({
                    totalUsers: 142,
                    totalActivities: 3500,
                    systemHealth: 'Healthy',
                    storageUsed: '2.4 GB'
                });
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    if (loading) {
        return <LinearProgress />;
    }

    const cards = [
        { title: 'Total Users', value: stats?.totalUsers, icon: <PeopleIcon fontSize="large" color="primary" />, color: '#E3F2FD' },
        { title: 'Activities', value: stats?.totalActivities, icon: <TrendingIcon fontSize="large" color="success" />, color: '#E8F5E9' },
        { title: 'System Health', value: stats?.systemHealth, icon: <StorageIcon fontSize="large" color="info" />, color: '#E1F5FE' },
        { title: 'Storage Used', value: stats?.storageUsed, icon: <WarningIcon fontSize="large" color="warning" />, color: '#FFF3E0' },
    ];

    return (
        <Box>
            <Typography variant="h4" gutterBottom>
                Admin Dashboard
            </Typography>

            <Grid container spacing={3} sx={{ mt: 2 }}>
                {cards.map((card) => (
                    <Grid item xs={12} sm={6} md={3} key={card.title}>
                        <Card sx={{ bgcolor: card.color, height: '100%' }}>
                            <CardContent>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Box>
                                        <Typography color="text.secondary" gutterBottom>
                                            {card.title}
                                        </Typography>
                                        <Typography variant="h4">
                                            {card.value}
                                        </Typography>
                                    </Box>
                                    {card.icon}
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>

            <Paper sx={{ p: 3, mt: 4 }}>
                <Typography variant="h6" gutterBottom>
                    Recent Activity
                </Typography>
                <Typography color="text.secondary">
                    No recent system alerts.
                </Typography>
            </Paper>
        </Box>
    );
};

export default AdminDashboard;
