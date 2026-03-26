import React, { useEffect, useState, useCallback } from 'react';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    LinearProgress,
    Alert,
    Button,
    Divider,
} from '@mui/material';
import {
    People as PeopleIcon,
    WorkspacePremium as PremiumIcon,
    TrendingUp as TrendingIcon,
    PersonAdd as PersonAddIcon,
    MonitorHeart as HealthIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { getDashboardStats, DashboardStats } from '../../services/adminService';
import errorTracker from '../../services/errorTrackingService';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || '';

interface PerformanceMetrics {
    uptime: number;
    memory: { heapUsed: number; heapTotal: number; rss: number };
    requestCount: number;
    timestamp: string;
}

function formatUptime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const AdminDashboard: React.FC = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [perfMetrics, setPerfMetrics] = useState<PerformanceMetrics | null>(null);

    const fetchPerformance = useCallback(async () => {
        if (!BACKEND_URL) return;
        try {
            const res = await fetch(`${BACKEND_URL}/api/admin/performance`, {
                headers: { Authorization: `Bearer ${(await import('../../config/supabase')).supabase.auth.getSession().then(s => s.data.session?.access_token || '')}` },
            });
            if (!res.ok) return;
            const data = await res.json() as PerformanceMetrics;
            setPerfMetrics(data);
        } catch {
            // Not critical — card shows "unavailable"
        }
    }, []);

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
        fetchPerformance();
    }, [fetchPerformance]);

    const handleExportErrorLog = () => {
        const logs = errorTracker.getStoredLogs();
        const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kivity-error-log-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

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

                {/* System Health card */}
                <Grid item xs={12} sm={6}>
                    <Card sx={{ bgcolor: '#F3E5F5', height: '100%' }}>
                        <CardContent>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <Typography color="text.secondary" gutterBottom variant="body2">
                                    System Health
                                </Typography>
                                <HealthIcon fontSize="large" sx={{ color: 'secondary.main' }} />
                            </Box>
                            <Divider sx={{ my: 1 }} />
                            {!BACKEND_URL ? (
                                <Typography variant="body2" color="text.secondary">
                                    Set REACT_APP_BACKEND_URL to enable backend metrics.
                                </Typography>
                            ) : perfMetrics ? (
                                <Box>
                                    <Typography variant="body2">
                                        <strong>Uptime:</strong> {formatUptime(perfMetrics.uptime)}
                                    </Typography>
                                    <Typography variant="body2">
                                        <strong>Heap:</strong> {perfMetrics.memory.heapUsed} MB / {perfMetrics.memory.heapTotal} MB
                                    </Typography>
                                    <Typography variant="body2">
                                        <strong>RSS:</strong> {perfMetrics.memory.rss} MB
                                    </Typography>
                                    <Typography variant="body2">
                                        <strong>Requests:</strong> {perfMetrics.requestCount.toLocaleString()}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        As of {new Date(perfMetrics.timestamp).toLocaleTimeString()}
                                    </Typography>
                                </Box>
                            ) : (
                                <Typography variant="body2" color="text.secondary">
                                    Backend metrics unavailable.
                                </Typography>
                            )}
                            <Box sx={{ mt: 2 }}>
                                <Button variant="outlined" size="small" onClick={handleExportErrorLog}>
                                    Export Error Log
                                </Button>
                                {BACKEND_URL && (
                                    <Button variant="outlined" size="small" sx={{ ml: 1 }} onClick={fetchPerformance}>
                                        Refresh
                                    </Button>
                                )}
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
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
                <Button variant="outlined" onClick={() => navigate('/admin/children')}>
                    Manage Children
                </Button>
            </Box>
        </Box>
    );
};

export default AdminDashboard;
