import React, { useState } from 'react';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
import {
  Box,
  Typography,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button
} from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';

interface PayPalButtonProps {
  amount: number;
  currency?: string;
  onSuccess?: (details: any) => void;
  onError?: (error: any) => void;
  onCancel?: () => void;
}

const PayPalButton: React.FC<PayPalButtonProps> = ({
  amount,
  currency = 'NZD',
  onSuccess,
  onError,
  onCancel
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [dialogMessage, setDialogMessage] = useState('');
  const [dialogType, setDialogType] = useState<'success' | 'error'>('success');

  // PayPal client ID - REPLACE WITH YOUR LIVE CLIENT ID FOR PRODUCTION
  // For development/testing: sandbox ID
  // For production: your live PayPal client ID
  const paypalClientId = process.env.REACT_APP_PAYPAL_CLIENT_ID || "YOUR_LIVE_PAYPAL_CLIENT_ID_HERE";
  const isClientIdConfigured = paypalClientId && paypalClientId !== "YOUR_LIVE_PAYPAL_CLIENT_ID_HERE";

  // Add YOUR Render backend URL here
  const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:10000';

  const showMessage = (message: string, type: 'success' | 'error') => {
    setDialogMessage(message);
    setDialogType(type);
    setShowDialog(true);
  };

  const handleCreateOrder = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!user) {
        throw new Error('User must be logged in to make a payment');
      }

      console.log('Creating PayPal order for amount:', amount, currency);

      const response = await fetch(`${BACKEND_URL}/api/payments/create-paypal-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.uid}` // Or session token
        },
        body: JSON.stringify({ amount, currency })
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const data = await response.json();
      console.log('PayPal order created:', data.orderId);

      return data.orderId;
    } catch (error: any) {
      console.error('Error creating PayPal order:', error);
      setError(error.message || 'Failed to create payment order');
      showMessage('Failed to create payment order. Please try again.', 'error');
      if (onError) onError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (data: any) => {
    try {
      setLoading(true);
      setError(null);

      console.log('Capturing PayPal payment for order:', data.orderID);

      const response = await fetch(`${BACKEND_URL}/api/payments/capture-paypal-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user?.uid || ''}`
        },
        body: JSON.stringify({ orderId: data.orderID })
      });

      if (!response.ok) {
        throw new Error('Failed to capture payment');
      }

      const captureData = await response.json();
      console.log('Payment capture result:', captureData);

      if (captureData.success) {
        setSuccess(true);
        showMessage(
          'Payment successful! Your account has been upgraded to Premium. You now have access to unlimited children and co-parent features!',
          'success'
        );

        if (onSuccess) {
          onSuccess({
            orderID: data.orderID,
            paymentID: captureData.paymentId,
            status: captureData.status
          });
        }

        // Redirect to success page with order ID for invoice display
        setTimeout(() => {
          window.location.href = `/premium-success?orderId=${data.orderID}`;
        }, 2000);
      } else {
        throw new Error('Payment was not completed successfully');
      }
    } catch (error: any) {
      console.error('Error capturing PayPal payment:', error);
      setError(error.message || 'Payment processing failed');
      showMessage('Payment processing failed. Please try again or contact support.', 'error');
      if (onError) onError(error);
    } finally {
      setLoading(false);
    }
  };

  const handleError = (error: any) => {
    console.error('PayPal error:', error);
    setError('Payment failed. Please try again.');
    showMessage('Payment failed. Please try again or contact support.', 'error');
    if (onError) onError(error);
  };

  const handleCancel = () => {
    console.log('Payment cancelled by user');
    showMessage('Payment was cancelled. You can try again anytime.', 'error');
    if (onCancel) onCancel();
  };

  if (!user) {
    return (
      <Alert severity="warning">
        Please log in to upgrade to Premium
      </Alert>
    );
  }

  // Show configuration error if PayPal client ID is not set
  if (!isClientIdConfigured) {
    return (
      <Box>
        <Alert severity="error" sx={{ mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Payment System Configuration Required
          </Typography>
          <Typography variant="body2" paragraph>
            PayPal payment integration is not yet configured for this environment.
            The PayPal client ID needs to be set up by the administrator.
          </Typography>
          <Typography variant="body2" paragraph>
            <strong>For users:</strong> Please contact support at support@kivity.app to process your premium upgrade.
          </Typography>
          <Typography variant="body2">
            <strong>For administrators:</strong> Set the REACT_APP_PAYPAL_CLIENT_ID environment variable with your PayPal client ID.
          </Typography>
        </Alert>

        <Box sx={{ textAlign: 'center', p: 3, border: '2px dashed #ccc', borderRadius: 2 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            💳 PayPal Payment Button
          </Typography>
          <Typography variant="body2" color="text.secondary">
            (Temporarily unavailable - configuration required)
          </Typography>
          <Box sx={{ mt: 2 }}>
            <Button
              variant="contained"
              color="primary"
              disabled
              sx={{ mr: 2 }}
            >
              Pay with PayPal - $4.99 NZD
            </Button>
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
            Please contact support to process your upgrade manually
          </Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} icon={<CheckCircleIcon />}>
          Payment successful! Your account has been upgraded to Premium.
        </Alert>
      )}

      <PayPalScriptProvider
        options={{
          clientId: paypalClientId,
          currency: currency,
          intent: "capture"
        }}
      >
        <Box sx={{ position: 'relative' }}>
          {loading && (
            <Box
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                zIndex: 10,
                borderRadius: 1
              }}
            >
              <CircularProgress />
            </Box>
          )}

          <PayPalButtons
            style={{
              layout: "vertical",
              color: "blue",
              shape: "rect",
              label: "paypal"
            }}
            createOrder={handleCreateOrder}
            onApprove={handleApprove}
            onError={handleError}
            onCancel={handleCancel}
            disabled={loading || success}
          />
        </Box>
      </PayPalScriptProvider>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2, textAlign: 'center' }}>
        💳 Secure payment powered by PayPal
      </Typography>

      <Dialog
        open={showDialog}
        onClose={() => setShowDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {dialogType === 'success' ? (
            <CheckCircleIcon color="success" />
          ) : (
            <ErrorIcon color="error" />
          )}
          {dialogType === 'success' ? 'Payment Successful!' : 'Payment Failed'}
        </DialogTitle>
        <DialogContent>
          <Typography>
            {dialogMessage}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setShowDialog(false)}
            variant="contained"
            color={dialogType === 'success' ? 'success' : 'primary'}
          >
            {dialogType === 'success' ? 'Great!' : 'OK'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PayPalButton; 