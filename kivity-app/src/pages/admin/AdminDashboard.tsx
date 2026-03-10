import React, { useEffect, useState } from 'react';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    LinearProgress,
    Alert,
    Button,
} from '@mui/material';
import {
    People as PeopleIcon,
    WorkspacePremium as PremiumIcon,
    TrendingUp as TrendingIcon,
    PersonAdd as PersonAddIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { getDashboardStats, DashboardStats } from '../../services/adminService';

const AdminDashboard: React.FC = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const data = await getDashboardStats();
                setStats(data);
                setError(null);
            } catch (err: unknown) {
                const e = err as { message?: string; details?: string };
                const detail =
                    e?.message ||
                    e?.details ||
                    (typeof err === 'object' ? JSON.stringify(err) : String(err)) ||
                    'Unknown error';
                setError(detail);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    if (loading) {
        return <LinearProgress />;
    }

    const formatCurrency = (amount: number) =>
        new Intl.NumberFormat('en-NZ', { style: 'currency', currency: 'NZD' }).format(amount);

    const cards = stats
        ? [
              {
                  title: 'Total Users',
                  value: stats.totalUsers.toLocaleString(),
                  icon: <PeopleIcon fontSize="large" color="primary" />,
                  color: '#E3F2FD',
                  action: () => navigate('/admin/users'),
                  caption: null as React.ReactNode,
              },
              {
                  title: 'Premium Users',
                  value: stats.premiumUsers.toLocaleString(),
                  icon: <PremiumIcon fontSize="large" color="success" />,
                  color: '#E8F5E9',
                  action: () => navigate('/admin/users'),
                  caption: (
                      <Typography variant="caption" color="text.secondary">
                          {Math.round((stats.premiumUsers / Math.max(stats.totalUsers, 1)) * 100)}% of users
                      </Typography>
                  ),
              },
              {
                  title: 'Total Revenue',
                  value: formatCurrency(stats.totalRevenue),
                  icon: <TrendingIcon fontSize="large" color="info" />,
                  color: '#E1F5FE',
                  action: () => navigate('/admin/payments'),
                  caption: (
                      <Typography variant="caption" color="text.secondary">
                          {stats.premiumUsers} paid accounts
                      </Typography>
                  ),
              },
              {
                  title: 'New Users (Month)',
                  value: stats.newUsersThisMonth.toLocaleString(),
                  icon: <PersonAddIcon fontSize="large" color="warning" />,
                  color: '#FFF3E0',
                  action: null,
                  caption:
                      stats.newUsersThisMonth > 0 ? (
                          <Typography variant="caption" sx={{ color: 'success.main' }}>
                              ▲ {stats.newUsersThisMonth} this month
                          </Typography>
                      ) : (
                          <Typography variant="caption" color="text.disabled">
                              No new users this month
                          </Typography>
                      ),
              },
          ]
        : [];

    return (
        <Box>
            <Typography variant="h4" gutterBottom>
                Admin Dashboard
            </Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}

            <Grid container spacing={3} sx={{ mt: 1 }}>
                {cards.map((card) => (
                    <Grid item xs={12} sm={6} md={3} key={card.title}>
                        <Card
                            sx={{
                                bgcolor: card.color,
                                height: '100%',
                                cursor: card.action ? 'pointer' : 'default',
                                transition: 'transform 0.15s',
                                '&:hover': card.action ? { transform: 'translateY(-2px)', boxShadow: 3 } : {},
                            }}
                            onClick={card.action || undefined}
                        >
                            <CardContent>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Box>
                                        <Typography color="text.secondary" gutterBottom variant="body2">
                                            {card.title}
                                        </Typography>
                                        <Typography variant="h4" fontWeight="bold">
                                            {card.value}
                                        </Typography>
                                        {card.caption && (
                                            <Box sx={{ mt: 0.5 }}>
                                                {card.caption}
                                            </Box>
                                        )}
                                    </Box>
                                    {card.icon}
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>

            <Box sx={{ mt: 4, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button variant="contained" onClick={() => navigate('/admin/users')}>
                    Manage Users
                </Button>
                <Button variant="outlined" onClick={() => navigate('/admin/payments')}>
                    View Payments
                </Button>
                <Button variant="outlined" onClick={() => navigate('/admin/database')}>
                    Database Tools
                </Button>
            </Box>
        </Box>
    );
};

export default AdminDashboard;
