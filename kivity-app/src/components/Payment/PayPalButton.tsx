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
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../config/firebase';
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

  const createPayPalOrder = httpsCallable(functions, 'createPayPalOrder');
  const capturePayPalPayment = httpsCallable(functions, 'capturePayPalPayment');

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
      
      const result = await createPayPalOrder({ 
        amount: amount, 
        currency: currency 
      });

      const data = result.data as any;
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
      
      const result = await capturePayPalPayment({ 
        orderId: data.orderID 
      });

      const captureData = result.data as any;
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