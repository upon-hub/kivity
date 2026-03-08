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
import { hasServiceKey } from '../../config/supabaseAdmin';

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
            } catch (err: any) {
                const detail =
                    err?.message ||
                    err?.details ||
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
              },
              {
                  title: 'Premium Users',
                  value: stats.premiumUsers.toLocaleString(),
                  icon: <PremiumIcon fontSize="large" color="success" />,
                  color: '#E8F5E9',
                  action: () => navigate('/admin/users'),
              },
              {
                  title: 'Total Revenue',
                  value: formatCurrency(stats.totalRevenue),
                  icon: <TrendingIcon fontSize="large" color="info" />,
                  color: '#E1F5FE',
                  action: () => navigate('/admin/payments'),
              },
              {
                  title: 'New Users (Month)',
                  value: stats.newUsersThisMonth.toLocaleString(),
                  icon: <PersonAddIcon fontSize="large" color="warning" />,
                  color: '#FFF3E0',
                  action: null,
              },
          ]
        : [];

    return (
        <Box>
            <Typography variant="h4" gutterBottom>
                Admin Dashboard
            </Typography>

            {!hasServiceKey && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    <strong>REACT_APP_SUPABASE_SERVICE_KEY is not set.</strong> Admin queries are
                    running with the anon key and will be blocked by RLS. Add the Supabase secret
                    (service role) key to Vercel environment variables, then redeploy.
                </Alert>
            )}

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
