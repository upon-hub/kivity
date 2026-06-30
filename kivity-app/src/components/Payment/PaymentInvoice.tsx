import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Divider,
  Grid,
  Chip,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  IconButton,
  Tooltip,
  useTheme,
  alpha,
  Alert
} from '@mui/material';
import {
  Receipt as ReceiptIcon,
  Print as PrintIcon,
  Download as DownloadIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Pending as PendingIcon,
  Cancel as CancelIcon,
  Email as EmailIcon
} from '@mui/icons-material';
import { InvoiceData, PaymentData } from '../../services/paymentService';

interface PaymentInvoiceProps {
  payment: PaymentData;
  showActions?: boolean;
  compact?: boolean;
}

const PaymentInvoice: React.FC<PaymentInvoiceProps> = ({ 
  payment, 
  showActions = true, 
  compact = false 
}) => {
  const theme = useTheme();
  const [printing, setPrinting] = useState(false);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircleIcon color="success" />;
      case 'failed':
        return <ErrorIcon color="error" />;
      case 'pending':
        return <PendingIcon color="warning" />;
      case 'cancelled':
        return <CancelIcon color="disabled" />;
      default:
        return <PendingIcon color="disabled" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'failed':
        return 'error';
      case 'pending':
        return 'warning';
      case 'cancelled':
        return 'default';
      default:
        return 'default';
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-NZ', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-NZ', {
      style: 'currency',
      currency: currency || 'NZD'
    }).format(amount);
  };

  const generateInvoiceNumber = () => {
    if (!payment.createdAt) return 'KIV-UNKNOWN';
    const date = new Date(payment.createdAt);
    return `KIV-${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${payment.stripeCheckoutSessionId?.slice(-6) || 'XXXXXX'}`;
  };

  const handlePrint = () => {
    setPrinting(true);
    window.print();
    setTimeout(() => setPrinting(false), 1000);
  };

  const handleDownload = () => {
    // In a real implementation, this would generate and download a PDF
    alert('PDF download functionality would be implemented here');
  };

  const handleEmailInvoice = () => {
    // In a real implementation, this would email the invoice
    alert('Email invoice functionality would be implemented here');
  };

  const invoiceNumber = generateInvoiceNumber();
  const description = payment.description || 'Kivity Premium Subscription - Unlimited children and co-parent features';

  return (
    <Paper 
      elevation={compact ? 1 : 3}
      sx={{ 
        p: compact ? 2 : 4,
        borderRadius: '16px',
        border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
        background: theme.palette.mode === 'dark' 
          ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)'
          : 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%)',
        '@media print': {
          boxShadow: 'none',
          border: '1px solid #000'
        }
      }}
    >
      {/* Header */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'flex-start',
        mb: 3,
        '@media print': {
          '& .no-print': {
            display: 'none'
          }
        }
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <ReceiptIcon sx={{ fontSize: 32, color: 'primary.main' }} />
          <Box>
            <Typography variant={compact ? "h6" : "h5"} fontWeight="bold">
              Payment Invoice
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Invoice #{invoiceNumber}
            </Typography>
          </Box>
        </Box>
        
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip
            icon={getStatusIcon(payment.status)}
            label={payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
            color={getStatusColor(payment.status) as any}
            variant="outlined"
            size={compact ? "small" : "medium"}
          />
        </Box>
      </Box>

      {/* Company Info */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Typography variant="h6" gutterBottom>
            From:
          </Typography>
          <Typography variant="body1" fontWeight="bold">
            Kivity
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Family Management Platform
          </Typography>
          <Typography variant="body2" color="text.secondary">
            support@kivity.app
          </Typography>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Typography variant="h6" gutterBottom>
            Bill To:
          </Typography>
          <Typography variant="body1" fontWeight="bold">
            {payment.email}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Customer ID: {payment.userId.slice(0, 8)}...
          </Typography>
        </Grid>
      </Grid>

      <Divider sx={{ my: 3 }} />

      {/* Payment Details */}
      <TableContainer>
        <Table size={compact ? "small" : "medium"}>
          <TableBody>
            <TableRow>
              <TableCell component="th" scope="row" sx={{ fontWeight: 'bold', width: '40%' }}>
                Description
              </TableCell>
              <TableCell>{description}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell component="th" scope="row" sx={{ fontWeight: 'bold' }}>
                Amount
              </TableCell>
              <TableCell sx={{ fontWeight: 'bold', fontSize: '1.1em' }}>
                {formatCurrency(payment.amount, payment.currency)}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell component="th" scope="row" sx={{ fontWeight: 'bold' }}>
                Payment Date
              </TableCell>
              <TableCell>{formatDate(payment.createdAt)}</TableCell>
            </TableRow>
            {payment.completedAt && (
              <TableRow>
                <TableCell component="th" scope="row" sx={{ fontWeight: 'bold' }}>
                  Completed Date
                </TableCell>
                <TableCell>{formatDate(payment.completedAt)}</TableCell>
              </TableRow>
            )}
            <TableRow>
              <TableCell component="th" scope="row" sx={{ fontWeight: 'bold' }}>
                Payment Method
              </TableCell>
              <TableCell>Stripe</TableCell>
            </TableRow>
            <TableRow>
              <TableCell component="th" scope="row" sx={{ fontWeight: 'bold' }}>
                Transaction ID
              </TableCell>
              <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.9em' }}>
                {payment.stripeCheckoutSessionId || payment.stripeSubscriptionId}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      {/* Status Information */}
      {payment.status === 'completed' && (
        <Alert 
          severity="success" 
          sx={{ mt: 3, borderRadius: '12px' }}
          icon={<CheckCircleIcon />}
        >
          <Typography variant="body2">
            <strong>Payment Successful!</strong> Your Family+ features have been activated.
            Thank you for upgrading to Kivity Family+!
          </Typography>
        </Alert>
      )}

      {payment.status === 'pending' && (
        <Alert 
          severity="warning" 
          sx={{ mt: 3, borderRadius: '12px' }}
          icon={<PendingIcon />}
        >
          <Typography variant="body2">
            <strong>Payment Pending:</strong> Your payment is being processed. 
            This may take a few minutes to complete.
          </Typography>
        </Alert>
      )}

      {payment.status === 'failed' && (
        <Alert 
          severity="error" 
          sx={{ mt: 3, borderRadius: '12px' }}
          icon={<ErrorIcon />}
        >
          <Typography variant="body2">
            <strong>Payment Failed:</strong> There was an issue processing your payment. 
            Please contact support if you need assistance.
          </Typography>
        </Alert>
      )}

      {/* Actions */}
      {showActions && !compact && (
        <Box sx={{ 
          display: 'flex', 
          gap: 2, 
          mt: 4, 
          pt: 3, 
          borderTop: `1px solid ${theme.palette.divider}`,
          flexWrap: 'wrap',
          '@media print': {
            display: 'none'
          }
        }}>
          <Tooltip title="Print Invoice">
            <Button
              variant="outlined"
              startIcon={<PrintIcon />}
              onClick={handlePrint}
              disabled={printing}
              sx={{ borderRadius: '12px' }}
            >
              Print
            </Button>
          </Tooltip>
          
          <Tooltip title="Download PDF">
            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={handleDownload}
              sx={{ borderRadius: '12px' }}
            >
              Download PDF
            </Button>
          </Tooltip>
          
          <Tooltip title="Email Invoice">
            <Button
              variant="outlined"
              startIcon={<EmailIcon />}
              onClick={handleEmailInvoice}
              sx={{ borderRadius: '12px' }}
            >
              Email Invoice
            </Button>
          </Tooltip>
        </Box>
      )}

      {/* Footer */}
      <Box sx={{ 
        mt: 4, 
        pt: 3, 
        borderTop: `1px solid ${theme.palette.divider}`,
        textAlign: 'center'
      }}>
        <Typography variant="body2" color="text.secondary">
          Thank you for choosing Kivity for your family management needs!
        </Typography>
        <Typography variant="caption" color="text.secondary">
          For support inquiries, please contact us at support@kivity.app
        </Typography>
      </Box>
    </Paper>
  );
};

export default PaymentInvoice; 