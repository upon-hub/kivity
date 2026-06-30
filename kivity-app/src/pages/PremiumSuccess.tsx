import React, { useEffect, useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useMediaQuery,
  useTheme,
  Divider
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Star as StarIcon,
  People as PeopleIcon,
  CalendarMonth as CalendarIcon,
  Notifications as NotificationsIcon,
  ChildCare as ChildCareIcon,
  ArrowForward as ArrowForwardIcon,
  Receipt as ReceiptIcon
} from '@mui/icons-material';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getPaymentByOrderId, PaymentData } from '../services/paymentService';
import PaymentInvoice from '../components/Payment/PaymentInvoice';
import Confetti from 'react-confetti';

const PremiumSuccess: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, userProfile, refreshUserData } = useAuth();
  const [searchParams] = useSearchParams();
  
  const [payment, setPayment] = useState<PaymentData | null>(null);
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [loadingPayment, setLoadingPayment] = useState(false);

  useEffect(() => {
    const initialize = async () => {
      // If arriving from Stripe checkout, refresh user profile so tier updates are reflected immediately
      const sessionId = searchParams.get('session_id');
      if (sessionId && user) {
        try {
          await refreshUserData();
        } catch (error) {
          console.error('Error refreshing user profile after Stripe checkout:', error);
        }
      }

      // Load payment details if a Stripe checkout session ID is in the URL
      const sessionId = searchParams.get('session_id') || searchParams.get('sessionId');
      if (sessionId && user) {
        try {
          setLoadingPayment(true);
          const paymentDetails = await getPaymentByOrderId(sessionId, user.uid);
          if (paymentDetails) {
            setPayment(paymentDetails);
          }
        } catch (error) {
          console.error('Error loading payment details:', error);
        } finally {
          setLoadingPayment(false);
        }
      }
    };

    initialize();
  }, [userProfile, searchParams, user, refreshUserData]);

  const premiumFeatures = [
    {
      icon: <ChildCareIcon color="primary" />,
      title: "Unlimited Children",
      description: "Add and manage unlimited child profiles"
    },
    {
      icon: <PeopleIcon color="primary" />,
      title: "Co-Parent Coordination",
      description: "Share schedules with other caregivers"
    },
    {
      icon: <CalendarIcon color="primary" />,
      title: "Calendar Sync",
      description: "Sync with Google Calendar, Outlook, and Apple Calendar"
    },
    {
      icon: <NotificationsIcon color="primary" />,
      title: "Advanced Notifications",
      description: "Smart reminders and conflict alerts"
    }
  ];

  return (
    <Box sx={{ 
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #e3f2fd 0%, #f3e5f5 100%)',
      py: 4
    }}>
      <Confetti
        width={window.innerWidth}
        height={window.innerHeight}
        recycle={false}
        numberOfPieces={200}
      />
      
      <Container maxWidth="md">
        <Paper 
          elevation={8}
          sx={{ 
            p: { xs: 3, md: 6 }, 
            textAlign: 'center',
            borderRadius: '24px',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.7) 100%)',
            backdropFilter: 'blur(10px)'
          }}
        >
          {/* Success Icon */}
          <Box sx={{ mb: 4 }}>
            <CheckCircleIcon 
              sx={{ 
                fontSize: 120, 
                color: 'success.main',
                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.1))'
              }} 
            />
          </Box>

          {/* Success Message */}
          <Typography 
            variant="h3" 
            component="h1" 
            gutterBottom
            sx={{ 
              fontWeight: 'bold',
              background: 'linear-gradient(45deg, #2e7d32, #1976d2)',
              backgroundClip: 'text',
              textFillColor: 'transparent',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Welcome to Family+! 🎉
          </Typography>

          <Typography variant="h5" color="text.secondary" sx={{ mb: 2 }}>
            Your payment was successful
          </Typography>

          <Typography variant="body1" sx={{ mb: 4, maxWidth: 600, mx: 'auto' }}>
            Thank you for upgrading to Kivity Family+! Your account has been activated with all Family+ features.
            You now have access to unlimited children, co-parent coordination, and advanced scheduling tools.
          </Typography>

          {/* Premium Badge */}
          <Box sx={{ mb: 4 }}>
            <Paper
              elevation={2}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                px: 3,
                py: 1,
                borderRadius: '50px',
                background: 'linear-gradient(45deg, #2196f3, #8e24aa)',
                color: 'white'
              }}
            >
              <StarIcon />
              <Typography variant="h6" fontWeight="bold">
                Family+ Member
              </Typography>
            </Paper>
          </Box>

          {/* Premium Features */}
          <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>
            Your Family+ Features:
          </Typography>

          <Grid container spacing={2} sx={{ mb: 4 }}>
            {premiumFeatures.map((feature, index) => (
              <Grid item xs={12} sm={6} key={index}>
                <Paper
                  elevation={1}
                  sx={{
                    p: 2,
                    height: '100%',
                    borderRadius: '12px',
                    background: 'rgba(255, 255, 255, 0.8)'
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                    {feature.icon}
                    <Typography variant="subtitle1" fontWeight="bold">
                      {feature.title}
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* Payment Receipt Section */}
          {payment && (
            <>
              <Divider sx={{ my: 4 }} />
              <Typography variant="h6" gutterBottom sx={{ textAlign: 'center', mb: 3 }}>
                Payment Receipt
              </Typography>
              <Paper 
                elevation={2}
                sx={{ 
                  p: 3, 
                  borderRadius: '16px',
                  background: 'rgba(255, 255, 255, 0.8)',
                  mb: 3
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" fontWeight="bold">
                    Payment Confirmed
                  </Typography>
                  <CheckCircleIcon color="success" />
                </Box>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="body2" color="text.secondary">
                      Amount Paid
                    </Typography>
                    <Typography variant="h6" fontWeight="bold">
                      {new Intl.NumberFormat('en-NZ', {
                        style: 'currency',
                        currency: payment.currency || 'NZD'
                      }).format(payment.amount)}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="body2" color="text.secondary">
                      Transaction ID
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                      {(payment.stripeCheckoutSessionId || payment.stripeSubscriptionId)?.slice(0, 16)}...
                    </Typography>
                  </Grid>
                </Grid>
                <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'center' }}>
                  <Button
                    variant="outlined"
                    startIcon={<ReceiptIcon />}
                    onClick={() => setInvoiceDialogOpen(true)}
                    sx={{ borderRadius: '12px' }}
                  >
                    View Full Invoice
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => navigate('/payment-history')}
                    sx={{ borderRadius: '12px' }}
                  >
                    Payment History
                  </Button>
                </Box>
              </Paper>
            </>
          )}

          {/* Action Buttons */}
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, justifyContent: 'center' }}>
            <Button
              variant="contained"
              size="large"
              startIcon={<ChildCareIcon />}
              onClick={() => navigate('/children')}
              sx={{
                background: 'linear-gradient(45deg, #2196f3, #8e24aa)',
                px: 4,
                py: 1.5,
                borderRadius: '12px',
                fontWeight: 'bold'
              }}
            >
              Manage Children
            </Button>
            
            <Button
              variant="outlined"
              size="large"
              startIcon={<PeopleIcon />}
              onClick={() => navigate('/children')}
              sx={{
                px: 4,
                py: 1.5,
                borderRadius: '12px',
                fontWeight: 'bold'
              }}
            >
              Invite Co-Parents
            </Button>
            
            <Button
              variant="text"
              size="large"
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate('/dashboard')}
              sx={{
                px: 4,
                py: 1.5,
                fontWeight: 'bold'
              }}
            >
              Go to Dashboard
            </Button>
          </Box>

          {/* Additional Info */}
          <Box sx={{ mt: 4, pt: 3, borderTop: '1px solid', borderColor: 'divider' }}>
            <Typography variant="body2" color="text.secondary">
              📧 A confirmation email has been sent to your email address.<br/>
              💬 Need help? Contact our support team anytime.
            </Typography>
          </Box>
        </Paper>

        {/* Invoice Dialog */}
        <Dialog
          open={invoiceDialogOpen}
          onClose={() => setInvoiceDialogOpen(false)}
          maxWidth="md"
          fullWidth
          fullScreen={isMobile}
          PaperProps={{
            sx: {
              borderRadius: isMobile ? 0 : '16px',
              minHeight: isMobile ? '100vh' : 'auto'
            }
          }}
        >
          <DialogTitle sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            pb: 1
          }}>
            <Typography variant="h6" fontWeight="bold">
              Payment Invoice
            </Typography>
            <Button 
              onClick={() => setInvoiceDialogOpen(false)}
              variant="text"
              sx={{ minWidth: 'auto', borderRadius: '8px' }}
            >
              ✕
            </Button>
          </DialogTitle>
          
          <DialogContent sx={{ p: 0 }}>
            {payment && (
              <Box sx={{ p: { xs: 2, sm: 3 } }}>
                <PaymentInvoice 
                  payment={payment} 
                  showActions={true}
                  compact={isMobile}
                />
              </Box>
            )}
          </DialogContent>
          
          <DialogActions sx={{ p: { xs: 2, sm: 3 } }}>
            <Button 
              onClick={() => setInvoiceDialogOpen(false)}
              variant="outlined"
              sx={{ borderRadius: '12px' }}
            >
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default PremiumSuccess; 