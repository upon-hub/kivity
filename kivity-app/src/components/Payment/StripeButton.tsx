import React, { useState } from 'react';
import { Box, Button, CircularProgress, Alert, Typography } from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import { useAuth } from '../../contexts/AuthContext';

interface StripeButtonProps {
  plan: 'family' | 'family_plus';
  label?: string;
  fullWidth?: boolean;
  promoCode?: string;
  referralCode?: string;
}

const StripeButton: React.FC<StripeButtonProps> = ({
  plan,
  label,
  fullWidth = true,
  promoCode,
  referralCode,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return <Alert severity="warning">Please log in to upgrade your plan</Alert>;
  }

  const buttonLabel = label || (plan === 'family' ? 'Continue to Payment — $6.99 NZD / year' : 'Continue to Payment — $19.99 NZD');

  const handleClick = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/payments/stripe-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.uid,
          plan,
          promoCode: promoCode || '',
          referralCode: referralCode || '',
        }),
      });

      const data: { url?: string; error?: string } = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to start checkout');
      }

      if (!data.url) {
        throw new Error('No checkout URL returned from server');
      }

      window.location.href = data.url;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Checkout failed';
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error} — or email{' '}
          <a href="mailto:support@kivity.app" style={{ color: 'inherit' }}>
            support@kivity.app
          </a>
        </Alert>
      )}

      <Button
        variant="contained"
        fullWidth={fullWidth}
        size="large"
        onClick={handleClick}
        disabled={loading}
        sx={{ borderRadius: '10px', fontWeight: 700, py: 1.5 }}
      >
        {loading ? (
          <CircularProgress size={24} color="inherit" />
        ) : (
          buttonLabel
        )}
      </Button>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, mt: 1.5 }}>
        <LockIcon sx={{ fontSize: '0.85rem', color: 'text.disabled' }} />
        <Typography variant="caption" color="text.disabled">
          Secure checkout powered by Stripe
        </Typography>
      </Box>
    </Box>
  );
};

export default StripeButton;
