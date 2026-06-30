import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
    Box,
    Paper,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Button,
    Chip,
    IconButton,
    Alert,
    CircularProgress,
    Stack,
    ToggleButtonGroup,
    ToggleButton,
    Tooltip,
    TextField,
    Card,
} from '@mui/material';
import {
    RemoveModerator as RevokePremiumIcon,
    CheckCircle as CheckCircleIcon,
    Error as ErrorIcon,
    Pending as PendingIcon,
    Cancel as CancelIcon,
    Download as DownloadIcon,
} from '@mui/icons-material';
import {
    getAllPayments,
    setUserPremium,
    AdminPaymentData,
} from '../../services/adminService';

type StatusFilter = 'all' | 'completed' | 'pending' | 'failed' | 'cancelled';

const PaymentManagement: React.FC = () => {
    const [payments, setPayments] = useState<AdminPaymentData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [revoking, setRevoking] = useState<string | null>(null);
    const [dateStart, setDateStart] = useState<string>('');
    const [dateEnd, setDateEnd] = useState<string>('');

    const fetchPayments = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getAllPayments();
            setPayments(data);
        } catch (err: unknown) {
            const e = err as { message?: string; details?: string };
            setError(e?.message || e?.details || 'Failed to load payments. Check RLS policies and Supabase connection.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPayments();
    }, [fetchPayments]);

    const handleRevokePremium = async (payment: AdminPaymentData) => {
        if (!window.confirm(`Revoke premium for ${payment.userEmail || payment.email}?`)) return;
        setRevoking(payment.id);
        try {
            await setUserPremium(payment.userId, false);
            setError(null);
        } catch (err: unknown) {
            const e = err as { message?: string };
            setError(e?.message || 'Failed to revoke premium.');
        } finally {
            setRevoking(null);
        }
    };

    const filtered = useMemo(() => {
        return payments
            .filter(p => statusFilter === 'all' || p.status === statusFilter)
            .filter(p => {
                if (dateStart && new Date(p.createdAt) < new Date(dateStart)) return false;
                if (dateEnd && new Date(p.createdAt) > new Date(dateEnd + 'T23:59:59')) return false;
                return true;
            });
    }, [payments, statusFilter, dateStart, dateEnd]);

    const totalRevenue = payments
        .filter(p => p.status === 'completed')
        .reduce((sum, p) => sum + (p.amount || 0), 0);

    const formatCurrency = (amount: number, currency = 'NZD') =>
        new Intl.NumberFormat('en-NZ', { style: 'currency', currency }).format(amount);

    const formatDate = (d?: string | null) => {
        if (!d) return '-';
        return new Date(d).toLocaleDateString('en-NZ', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'completed': return <CheckCircleIcon color="success" fontSize="small" />;
            case 'failed': return <ErrorIcon color="error" fontSize="small" />;
            case 'pending': return <PendingIcon color="warning" fontSize="small" />;
            case 'cancelled': return <CancelIcon color="disabled" fontSize="small" />;
            default: return <PendingIcon color="disabled" fontSize="small" />;
        }
    };

    const getStatusColor = (status: string): 'success' | 'error' | 'warning' | 'default' => {
        switch (status) {
            case 'completed': return 'success';
            case 'failed': return 'error';
            case 'pending': return 'warning';
            default: return 'default';
        }
    };

    const handleExportCSV = () => {
        const headers = ['Date', 'User Email', 'Amount', 'Status', 'Stripe Session ID'];
        const rows = filtered.map(p => [
            new Date(p.createdAt).toLocaleDateString('en-NZ'),
            p.userEmail || p.email || p.userId,
            formatCurrency(p.amount, p.currency),
            p.status,
            p.stripeCheckoutSessionId || '-',
        ]);
        const csv = [headers, ...rows]
            .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
            .join('\n');
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `kivity-payments-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
                <Box>
                    <Typography variant="h5" gutterBottom>
                        Payment Management
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Total revenue (completed):{' '}
                        <strong>{formatCurrency(totalRevenue)}</strong>
                        {' '}across {payments.filter(p => p.status === 'completed').length} transactions
                    </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                    <Button
                        variant="outlined"
                        size="small"
                        startIcon={<DownloadIcon />}
                        onClick={handleExportCSV}
                    >
                        Export CSV
                    </Button>
                    <Button variant="outlined" size="small" onClick={fetchPayments} disabled={loading}>
                        Refresh
                    </Button>
                </Stack>
            </Stack>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

            <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                <TextField
                    label="From"
                    type="date"
                    size="small"
                    value={dateStart}
                    onChange={(e) => setDateStart(e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    sx={{ width: 160 }}
                />
                <TextField
                    label="To"
                    type="date"
                    size="small"
                    value={dateEnd}
                    onChange={(e) => setDateEnd(e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    sx={{ width: 160 }}
                />
                {(dateStart || dateEnd) && (
                    <Button size="small" onClick={() => { setDateStart(''); setDateEnd(''); }}>Clear</Button>
                )}
            </Box>

            <ToggleButtonGroup
                value={statusFilter}
                exclusive
                onChange={(_, val) => { if (val) setStatusFilter(val); }}
                size="small"
                sx={{ mb: 2 }}
            >
                <ToggleButton value="all">All ({payments.length})</ToggleButton>
                <ToggleButton value="completed">
                    Completed ({payments.filter(p => p.status === 'completed').length})
                </ToggleButton>
                <ToggleButton value="pending">
                    Pending ({payments.filter(p => p.status === 'pending').length})
                </ToggleButton>
                <ToggleButton value="failed">
                    Failed ({payments.filter(p => p.status === 'failed').length})
                </ToggleButton>
                <ToggleButton value="cancelled">
                    Cancelled ({payments.filter(p => p.status === 'cancelled').length})
                </ToggleButton>
            </ToggleButtonGroup>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <>
                    {/* Mobile card view */}
                    <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
                        {filtered.map((payment) => (
                            <Card key={payment.id} sx={{ mb: 1.5, p: 2 }}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <Box>
                                        <Typography variant="subtitle2" fontWeight={600}>
                                            {payment.userEmail || payment.email || payment.userId}
                                        </Typography>
                                        {payment.userDisplayName && (
                                            <Typography variant="caption" color="text.secondary">
                                                {payment.userDisplayName}
                                            </Typography>
                                        )}
                                    </Box>
                                    <Typography variant="subtitle1" fontWeight={700}>
                                        {formatCurrency(payment.amount, payment.currency)}
                                    </Typography>
                                </Box>
                                <Box sx={{ display: 'flex', gap: 1, mt: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                                    <Chip
                                        label={payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                                        size="small"
                                        color={getStatusColor(payment.status)}
                                    />
                                    <Typography variant="caption" color="text.secondary">
                                        {new Date(payment.createdAt).toLocaleDateString('en-NZ', { year: 'numeric', month: 'short', day: 'numeric' })}
                                    </Typography>
                                </Box>
                                {payment.stripeCheckoutSessionId && (
                                    <Typography
                                        variant="caption"
                                        color="text.disabled"
                                        sx={{ mt: 0.5, display: 'block' }}
                                        title={payment.stripeCheckoutSessionId}
                                    >
                                        Stripe: {payment.stripeCheckoutSessionId.substring(0, 16)}...
                                    </Typography>
                                )}
                            </Card>
                        ))}
                        {filtered.length === 0 && (
                            <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                                No results match your filters
                            </Typography>
                        )}
                    </Box>

                    {/* Desktop table view */}
                    <Box sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', display: { xs: 'none', sm: 'block' } }}>
                        <Box sx={{ minWidth: 600 }}>
                            <TableContainer component={Paper}>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Date</TableCell>
                                            <TableCell>User</TableCell>
                                            <TableCell>Amount</TableCell>
                                            <TableCell>Status</TableCell>
                                            <TableCell>Stripe Session ID</TableCell>
                                            <TableCell align="right">Actions</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filtered.map(payment => (
                                            <TableRow key={payment.id} hover>
                                                <TableCell>{formatDate(payment.createdAt)}</TableCell>
                                                <TableCell>
                                                    <Typography variant="body2">
                                                        {payment.userEmail || payment.email}
                                                    </Typography>
                                                    {payment.userDisplayName && (
                                                        <Typography variant="caption" color="text.secondary">
                                                            {payment.userDisplayName}
                                                        </Typography>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" fontWeight="bold">
                                                        {formatCurrency(payment.amount, payment.currency)}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Chip
                                                        icon={getStatusIcon(payment.status)}
                                                        label={payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                                                        color={getStatusColor(payment.status)}
                                                        size="small"
                                                        variant="outlined"
                                                    />
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                                                        {payment.stripeCheckoutSessionId
                                                            ? `${payment.stripeCheckoutSessionId.slice(0, 16)}...`
                                                            : '-'}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell align="right">
                                                    {payment.status === 'completed' && (
                                                        <Tooltip title="Revoke Premium (no refund — use Stripe for refunds)">
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    color="warning"
                                                                    onClick={() => handleRevokePremium(payment)}
                                                                    disabled={revoking === payment.id}
                                                                >
                                                                    {revoking === payment.id ? (
                                                                        <CircularProgress size={16} />
                                                                    ) : (
                                                                        <RevokePremiumIcon fontSize="small" />
                                                                    )}
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {filtered.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={6} sx={{ textAlign: 'center', py: 4 }}>
                                                    <Typography color="text.secondary">No results match your filters</Typography>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Box>
                    </Box>
                </>
            )}
        </Box>
    );
};

export default PaymentManagement;
