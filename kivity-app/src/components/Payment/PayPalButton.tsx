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
  /** 'one_time' = Family+ lifetime capture; 'subscription' = Family yearly recurring */
  mode?: 'one_time' | 'subscription';
  onSuccess?: (details: { orderID?: string; subscriptionID?: string; paymentID?: string; status: string }) => void;
  onError?: (error: unknown) => void;
  onCancel?: () => void;
}

const PayPalButton: React.FC<PayPalButtonProps> = ({
  amount,
  currency = 'NZD',
  mode = 'one_time',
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

  const paypalClientId = process.env.REACT_APP_PAYPAL_CLIENT_ID || 'YOUR_LIVE_PAYPAL_CLIENT_ID_HERE';
  const isClientIdConfigured = paypalClientId && paypalClientId !== 'YOUR_LIVE_PAYPAL_CLIENT_ID_HERE';

  const showMessage = (message: string, type: 'success' | 'error') => {
    setDialogMessage(message);
    setDialogType(type);
    setShowDialog(true);
  };

  // ── One-time order (Family+ lifetime) ──────────────────────────────────────

  const handleCreateOrder = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!user) throw new Error('User must be logged in to make a payment');

      const response = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, currency, userId: user.uid }),
      });

      if (!response.ok) throw new Error('Network response was not ok');

      const data = await response.json();
      return data.orderId;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create payment order';
      setError(msg);
      showMessage('Failed to create payment order. Please try again.', 'error');
      if (onError) onError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (data: { orderID: string }) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/payments/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: data.orderID, userId: user?.uid }),
      });

      if (!response.ok) throw new Error('Failed to capture payment');

      const captureData = await response.json();

      if (captureData.success) {
        setSuccess(true);
        showMessage(
          'Payment successful! Your account has been upgraded to Family+. You now have access to all features including Chores, Messages, and Grocery!',
          'success'
        );

        if (onSuccess) {
          onSuccess({ orderID: data.orderID, paymentID: captureData.paymentId, status: captureData.status });
        }

        setTimeout(() => {
          window.location.href = `/premium-success?orderId=${data.orderID}`;
        }, 2000);
      } else {
        throw new Error('Payment was not completed successfully');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Payment processing failed';
      setError(msg);
      showMessage('Payment processing failed. Please try again or contact support.', 'error');
      if (onError) onError(err);
    } finally {
      setLoading(false);
    }
  };

  // ── Subscription (Family yearly) ───────────────────────────────────────────

  const handleCreateSubscription = async (_data: Record<string, unknown>, _actions: unknown) => {
    try {
      setLoading(true);
      setError(null);

      if (!user) throw new Error('User must be logged in to subscribe');

      // Use PayPal SDK native subscription creation via plan ID
      // The plan ID is embedded at PayPal level; we call our backend to get the plan ID
      // and return it via actions.subscription.create for the SDK to handle the redirect.
      const response = await fetch('/api/payments/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uid }),
      });

      if (!response.ok) throw new Error('Failed to initiate subscription');

      const data = await response.json();

      if (data.approvalUrl) {
        // Redirect to PayPal approval page (fallback for environments where SDK subscription flow isn't available)
        window.location.href = data.approvalUrl;
        return '';
      }

      // If no approval URL, let SDK handle via plan ID flow
      return data.subscriptionId || '';
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to initiate subscription';
      setError(msg);
      showMessage('Failed to initiate subscription. Please try again.', 'error');
      if (onError) onError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleSubscriptionApprove = async (data: { subscriptionID?: string }) => {
    try {
      setLoading(true);
      setSuccess(true);
      showMessage(
        'Subscription activated! Your account has been upgraded to the Family plan. Enjoy unlimited children and co-parent features!',
        'success'
      );

      if (onSuccess) {
        onSuccess({ subscriptionID: data.subscriptionID, status: 'ACTIVE' });
      }

      setTimeout(() => {
        window.location.href = '/premium-success?type=subscription';
      }, 2000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Subscription approval failed';
      setError(msg);
      showMessage('Subscription approval failed. Please contact support.', 'error');
      if (onError) onError(err);
    } finally {
      setLoading(false);
    }
  };

  // ── Shared handlers ────────────────────────────────────────────────────────

  const handleError = (err: unknown) => {
    console.error('PayPal error:', err);
    setError('Payment failed. Please try again.');
    showMessage('Payment failed. Please try again or contact support.', 'error');
    if (onError) onError(err);
  };

  const handleCancel = () => {
    showMessage('Payment was cancelled. You can try again anytime.', 'error');
    if (onCancel) onCancel();
  };

  // ── Guards ─────────────────────────────────────────────────────────────────

  if (!user) {
    return <Alert severity="warning">Please log in to upgrade your plan</Alert>;
  }

  if (!isClientIdConfigured) {
    return (
      <Box>
        <Alert severity="error" sx={{ mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Payment System Configuration Required
          </Typography>
          <Typography variant="body2" paragraph>
            PayPal payment integration is not yet configured for this environment.
          </Typography>
          <Typography variant="body2">
            <strong>For administrators:</strong> Set the REACT_APP_PAYPAL_CLIENT_ID environment variable.
          </Typography>
        </Alert>
        <Box sx={{ textAlign: 'center', p: 3, border: '2px dashed #ccc', borderRadius: 2 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            PayPal Payment Button
          </Typography>
          <Typography variant="body2" color="text.secondary">
            (Temporarily unavailable — configuration required)
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
            Please contact support@kivity.app to process your upgrade manually
          </Typography>
        </Box>
      </Box>
    );
  }

  const isSubscription = mode === 'subscription';

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} icon={<CheckCircleIcon />}>
          {isSubscription
            ? 'Subscription activated! Your Family plan is now active.'
            : 'Payment successful! Your account has been upgraded to Family+.'}
        </Alert>
      )}

      <PayPalScriptProvider
        options={{
          clientId: paypalClientId,
          currency: currency,
          intent: isSubscription ? 'subscription' : 'capture',
          ...(isSubscription ? { vault: 'true' } : {}),
        }}
      >
        <Box sx={{ position: 'relative' }}>
          {loading && (
            <Box
              sx={{
                position: 'absolute',
                top: 0, left: 0, right: 0, bottom: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                zIndex: 10,
                borderRadius: 1,
              }}
            >
              <CircularProgress />
            </Box>
          )}

          {isSubscription ? (
            <PayPalButtons
              style={{ layout: 'vertical', color: 'blue', shape: 'rect', label: 'subscribe' }}
              createSubscription={handleCreateSubscription as unknown as Parameters<typeof PayPalButtons>[0]['createSubscription']}
              onApprove={handleSubscriptionApprove as Parameters<typeof PayPalButtons>[0]['onApprove']}
              onError={handleError}
              onCancel={handleCancel}
              disabled={loading || success}
            />
          ) : (
            <PayPalButtons
              style={{ layout: 'vertical', color: 'blue', shape: 'rect', label: 'paypal' }}
              createOrder={handleCreateOrder}
              onApprove={handleApprove as Parameters<typeof PayPalButtons>[0]['onApprove']}
              onError={handleError}
              onCancel={handleCancel}
              disabled={loading || success}
            />
          )}
        </Box>
      </PayPalScriptProvider>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2, textAlign: 'center' }}>
        Secure payment powered by PayPal
      </Typography>

      <Dialog open={showDialog} onClose={() => setShowDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {dialogType === 'success' ? (
            <CheckCircleIcon color="success" />
          ) : (
            <ErrorIcon color="error" />
          )}
          {dialogType === 'success' ? 'Success!' : 'Payment Failed'}
        </DialogTitle>
        <DialogContent>
          <Typography>{dialogMessage}</Typography>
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
