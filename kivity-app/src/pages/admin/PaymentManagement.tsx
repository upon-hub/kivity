import React, { useEffect, useState, useCallback } from 'react';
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
} from '@mui/material';
import {
    RemoveModerator as RevokePremiumIcon,
    CheckCircle as CheckCircleIcon,
    Error as ErrorIcon,
    Pending as PendingIcon,
    Cancel as CancelIcon,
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

    const fetchPayments = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getAllPayments();
            setPayments(data);
        } catch (err: any) {
            setError(err?.message || err?.details || 'Failed to load payments. Check RLS policies and Supabase connection.');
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
        } catch (err: any) {
            setError(err?.message || 'Failed to revoke premium.');
        } finally {
            setRevoking(null);
        }
    };

    const filtered = statusFilter === 'all'
        ? payments
        : payments.filter(p => p.status === statusFilter);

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
                <Button variant="outlined" size="small" onClick={fetchPayments} disabled={loading}>
                    Refresh
                </Button>
            </Stack>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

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
                <TableContainer component={Paper}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Date</TableCell>
                                <TableCell>User</TableCell>
                                <TableCell>Amount</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>PayPal Order ID</TableCell>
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
                                            {payment.paypalOrderId
                                                ? `${payment.paypalOrderId.slice(0, 16)}...`
                                                : '-'}
                                        </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                        {payment.status === 'completed' && (
                                            <Tooltip title="Revoke Premium (no refund — use PayPal for refunds)">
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
                                    <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                        No payments found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
        </Box>
    );
};

export default PaymentManagement;
