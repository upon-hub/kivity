import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  useTheme,
  useMediaQuery,
  Card,
  CardContent,
  CardActions,
  Button,
  Divider,
  Chip,
  alpha,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  People as PeopleIcon,
  CalendarMonth as CalendarIcon,
  Notifications as NotificationsIcon,
  Sync as SyncIcon,
  Star as StarIcon,
  ChildCare as ChildCareIcon,
  Schedule as ScheduleIcon,
  Support as SupportIcon,
  ExpandMore as ExpandMoreIcon,
  HelpOutline as HelpIcon,
  Security as SecurityIcon,
  Speed as SpeedIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import PayPalButton from '../components/Payment/PayPalButton';

const PremiumUpgrade: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));
  const { user, userProfile } = useAuth();
  const isDarkMode = theme.palette.mode === 'dark';
  const [expandedFaq, setExpandedFaq] = useState<string | false>(false);

  const handlePaymentSuccess = (details: any) => {
    console.log('Payment successful:', details);
    // Refresh the page or redirect to show updated premium status
    setTimeout(() => {
      window.location.reload();
    }, 2000);
  };

  const handlePaymentError = (error: any) => {
    console.error('Payment error:', error);
  };

  const handlePaymentCancel = () => {
    console.log('Payment cancelled');
  };

  const handleFaqChange = (panel: string) => (event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpandedFaq(isExpanded ? panel : false);
  };

  const faqData = [
    {
      id: 'pricing',
      question: 'How much does Premium cost?',
      answer: 'Premium costs $4.99/month - less than a coffee! Compare that to hardware calendar solutions that cost $200-400+ one-time. No hardware purchase needed, and you can cancel anytime.'
    },
    {
      id: 'features',
      question: 'What features do I get with Premium?',
      answer: 'Premium includes unlimited children profiles (vs 1 in free), real-time co-parent coordination across households, ability to invite and collaborate with other caregivers, shared activity management, advanced conflict detection, and priority support. Note: All other features like recurring activities, PDF exports, and batch operations are available to all users.'
    },
    {
      id: 'coparent',
      question: 'How does co-parent coordination work?',
      answer: 'You can invite other caregivers (ex-partners, grandparents, etc.) to view and manage your children\'s schedules in real-time. Both parents see schedule changes instantly, coordinate pickup/drop-offs seamlessly, and stay synchronized across different households. This is a unique feature that hardware calendar solutions cannot provide.'
    },
    {
      id: 'vs-hardware',
      question: 'How does Kivity compare to hardware calendar devices?',
      answer: 'Kivity is software-based, so you can access it anywhere on any device - no $200+ hardware purchase needed. More importantly, Kivity is built specifically for co-parenting families with real-time sync between households, which hardware solutions cannot provide. Plus, at $4.99/month vs $200-400 one-time, it\'s more cost-effective and flexible.'
    },
    {
      id: 'payment',
      question: 'Is the payment secure?',
      answer: 'Yes! We use PayPal for secure payment processing. Your financial information is never stored on our servers, and all transactions are encrypted.'
    },
    {
      id: 'activation',
      question: 'How quickly is Premium activated?',
      answer: 'Premium features are activated instantly after successful payment. You\'ll see all premium features available immediately in your account.'
    },
    {
      id: 'support',
      question: 'What if I need help or have issues?',
      answer: 'Premium users get priority support via email at support@kivity.app. We typically respond within 24 hours and prioritize premium user requests.'
    },
    {
      id: 'refund',
      question: 'Can I get a refund?',
      answer: 'We offer a 30-day money-back guarantee. If you\'re not satisfied with Premium, contact us within 30 days for a full refund.'
    },
    {
      id: 'family',
      question: 'Does Premium apply to my whole family?',
      answer: 'Yes! When you upgrade to Premium, all features apply to your account and any co-parents you invite. Everyone benefits from the premium experience.'
    }
  ];

  // If user is already premium, show different content
  if (userProfile?.isPremium) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: '16px' }}>
          <CheckCircleIcon sx={{ fontSize: 80, color: 'success.main', mb: 2 }} />
          <Typography variant="h4" gutterBottom>
            You're Already Premium!
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ mb: 3 }}>
            Thank you for supporting Kivity. You have access to all premium features.
          </Typography>
          <Button 
            variant="contained" 
            onClick={() => navigate('/children')}
            sx={{ mr: 2, borderRadius: '12px' }}
          >
            Manage Children
          </Button>
          <Button 
            variant="outlined" 
            onClick={() => navigate('/dashboard')}
            sx={{ borderRadius: '12px' }}
          >
            Go to Dashboard
          </Button>
        </Paper>
      </Container>
    );
  }

  return (
    <Box sx={{ 
      bgcolor: isDarkMode ? '#121212' : '#f5f5f5',
      minHeight: '100vh',
      py: 4
    }}>
      <Container maxWidth="lg">
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: 6 }}>
          <Typography 
            variant="h3" 
            component="h1"
            sx={{ 
              fontWeight: 800,
              mb: 2,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
              backgroundClip: 'text',
              textFillColor: 'transparent',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}
          >
            Upgrade to Premium
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 700, mx: 'auto', mb: 2 }}>
            The only calendar built for co-parenting families. Real-time sync across households.
          </Typography>
          
          {/* Competitive Advantage Alert */}
          <Alert 
            severity="info" 
            sx={{ 
              maxWidth: 800, 
              mx: 'auto', 
              mb: 3,
              borderRadius: 2,
              bgcolor: alpha('#06B6D4', 0.1),
              border: `1px solid ${alpha('#06B6D4', 0.3)}`
            }}
          >
            <Typography 
              variant="body1" 
              sx={{ 
                fontWeight: 700,
                mb: 1,
                fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              }}
            >
              Why Kivity vs Hardware Calendar Devices?
            </Typography>
            <Typography variant="body2" component="div">
              <Box component="span" sx={{ fontWeight: 600 }}>• No $200-400 hardware purchase</Box> - Works on devices you already own<br/>
              <Box component="span" sx={{ fontWeight: 600 }}>• Access anywhere</Box> - Phone, tablet, computer (not just home)<br/>
              <Box component="span" sx={{ fontWeight: 600 }}>• Co-parenting built-in</Box> - Real-time sync between households (hardware can't do this)<br/>
              <Box component="span" sx={{ fontWeight: 600 }}>• $4.99/month</Box> vs $200+ one-time - More flexible, less upfront cost
            </Typography>
          </Alert>
          
          {/* Enhanced Free vs Premium Comparison Table */}
          <Card sx={{ 
            maxWidth: 800, 
            mx: 'auto', 
            mb: 4, // Will add margin-bottom for PayPal button section
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: '16px',
            overflow: 'hidden'
          }}>
            <Box sx={{ 
              background: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
              p: 2,
              textAlign: 'center'
            }}>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 800,
                  fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                  color: 'text.primary',
                  letterSpacing: '-0.01em',
                }}
                gutterBottom
              >
                Free vs Premium Comparison
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Choose the plan that's right for your family
              </Typography>
            </Box>
            
            <Grid container>
              {/* Free Plan Column */}
              <Grid item xs={12} md={6}>
                <Box sx={{ p: {xs: 2, md: 4}, borderRight: { md: '1px solid' }, borderColor: 'divider', height: '100%' }}>
                  <Box sx={{ textAlign: 'center', mb: 3 }}>
                    <Typography 
                      variant="h5" 
                      sx={{ 
                        fontWeight: 700,
                        fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                        color: 'text.primary',
                      }}
                    >
                      Free Plan
                    </Typography>
                    <Typography 
                      variant="h3" 
                      sx={{ 
                        fontWeight: 800,
                        fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                        color: 'text.primary',
                        my: 1,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      $0
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                      Forever free
                    </Typography>
                  </Box>
                  
                  <List dense>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <Typography color="warning.main" variant="h6">⚠️</Typography>
                      </ListItemIcon>
                      <ListItemText
                        primary="Up to 2 children only"
                        primaryTypographyProps={{ variant: 'body1', color: 'text.secondary' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <Typography color="success.main" variant="h6">✅</Typography>
                      </ListItemIcon>
                      <ListItemText
                        primary="Full activity management"
                        primaryTypographyProps={{ variant: 'body1' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <Typography color="success.main" variant="h6">✅</Typography>
                      </ListItemIcon>
                      <ListItemText
                        primary="Recurring activities & templates"
                        primaryTypographyProps={{ variant: 'body1' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <Typography color="success.main" variant="h6">✅</Typography>
                      </ListItemIcon>
                      <ListItemText
                        primary="Full calendar views & PDF export"
                        primaryTypographyProps={{ variant: 'body1' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <Typography color="success.main" variant="h6">✅</Typography>
                      </ListItemIcon>
                      <ListItemText
                        primary="Smart conflict detection"
                        primaryTypographyProps={{ variant: 'body1' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <Typography color="success.main" variant="h6">✅</Typography>
                      </ListItemIcon>
                      <ListItemText
                        primary="Batch operations & drag-drop"
                        primaryTypographyProps={{ variant: 'body1' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <Typography color="error.main" variant="h6">❌</Typography>
                      </ListItemIcon>
                      <ListItemText
                        primary="No co-parent sharing"
                        primaryTypographyProps={{ variant: 'body1', color: 'text.secondary' }}
                      />
                    </ListItem>
                  </List>
                </Box>
              </Grid>
              
              {/* Premium Plan Column - ENHANCED */}
              <Grid item xs={12} md={6}>
                <Box sx={{ 
                  p: {xs: 2, md: 4}, 
                  background: isDarkMode 
                    ? 'linear-gradient(135deg, rgba(33, 150, 243, 0.15) 0%, rgba(156, 39, 176, 0.15) 100%)'
                    : 'linear-gradient(135deg, rgba(33, 150, 243, 0.08) 0%, rgba(156, 39, 176, 0.08) 100%)',
                  position: 'relative',
                  height: '100%'
                }}>
                  <Chip
                    label="RECOMMENDED"
                    sx={{
                      position: 'absolute',
                      top: 16,
                      right: 16,
                      background: 'linear-gradient(45deg, #2196f3, #8e24aa)',
                      color: 'white',
                      fontWeight: 'bold',
                      fontSize: '0.75rem',
                      height: '24px',
                      zIndex: 1
                    }}
                  />
                  
                  <Box sx={{ textAlign: 'center', mb: 3, mt: isMobile ? 3 : 0 }}>
                    <StarIcon sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
                    <Typography 
                      variant="h5" 
                      component="h2" 
                      sx={{ 
                        fontWeight: 800,
                        fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                        color: 'primary.main',
                        letterSpacing: '-0.01em',
                      }}
                    >
                      Premium
                    </Typography>
                    <Typography 
                      variant="body1" 
                      color="text.secondary" 
                      sx={{ 
                        mb: 2,
                        fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                      }}
                    >
                      Everything you need for seamless family coordination
                    </Typography>
                    <Box sx={{ mb: 2 }}>
                      <Typography 
                        variant="h3" 
                        component="span" 
                        sx={{ 
                          fontWeight: 800,
                          fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                          color: 'primary.main',
                          letterSpacing: '-0.02em',
                        }}
                      >
                        $4.99
                      </Typography>
                      <Typography variant="h6" component="span" color="text.secondary" sx={{ ml: 1 }}>
                        NZD
                      </Typography>
                      <Typography variant="body1" color="text.secondary">
                        One-time payment • Lifetime access
                      </Typography>
                    </Box>
                  </Box>
                  
                  <List dense>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <CheckCircleIcon color="success" sx={{ fontSize: '1.5rem' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Everything in Free tier"
                        primaryTypographyProps={{ variant: 'body1', fontWeight: 'medium' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <StarIcon sx={{ fontSize: '1.5rem', color: 'primary.main' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Unlimited children profiles"
                        primaryTypographyProps={{ variant: 'body1', fontWeight: 'medium', color: 'primary.main' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <StarIcon sx={{ fontSize: '1.5rem', color: 'primary.main' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Co-parent coordination"
                        primaryTypographyProps={{ variant: 'body1', fontWeight: 'medium', color: 'primary.main' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <StarIcon sx={{ fontSize: '1.5rem', color: 'primary.main' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Invite co-parents to collaborate"
                        primaryTypographyProps={{ variant: 'body1', fontWeight: 'medium', color: 'primary.main' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <StarIcon sx={{ fontSize: '1.5rem', color: 'primary.main' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Shared activity management"
                        primaryTypographyProps={{ variant: 'body1', fontWeight: 'medium', color: 'primary.main' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <StarIcon sx={{ fontSize: '1.5rem', color: 'primary.main' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Cross-household synchronization"
                        primaryTypographyProps={{ variant: 'body1', fontWeight: 'medium', color: 'primary.main' }}
                      />
                    </ListItem>
                    <ListItem disablePadding sx={{ py: 1 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        <StarIcon sx={{ fontSize: '1.5rem', color: 'primary.main' }} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Priority support"
                        primaryTypographyProps={{ variant: 'body1', fontWeight: 'medium', color: 'primary.main' }}
                      />
                    </ListItem>
                  </List>
                </Box>
              </Grid>
            </Grid>
          </Card>

          {/* PayPal Button Section - MOVED & CENTERED */}
          <Paper elevation={3} sx={{ p: {xs:2, md:4}, mt: 4, mb: 6, borderRadius: '16px', maxWidth: 600, mx: 'auto' }}>
            <Box sx={{ width: '100%', textAlign: 'center' }}>
              <Typography 
                variant="h5" 
                sx={{ 
                  fontWeight: 800,
                  fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                  letterSpacing: '-0.01em',
                  mb: 2,
                }}
                gutterBottom
              >
                Ready to Go Premium?
              </Typography>
              <Typography variant="h6" gutterBottom sx={{ mb: 3 }}>
                🔒 Secure Payment with PayPal
              </Typography>
              
              <PayPalButton
                amount={4.99}
                currency="NZD"
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
                onCancel={handlePaymentCancel}
              />
              
              <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', mt: 3 }}>
                ✨ Instant activation • 30-day money-back guarantee
              </Typography>
            </Box>
          </Paper>

        </Box>

        {/* Why Choose Premium */}
        <Box sx={{ textAlign: 'center', mt: 6 }}>
          <Typography variant="h5" gutterBottom>
            Why Choose Premium?
          </Typography>
          <Grid container spacing={3} sx={{ mt: 2 }}>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, height: '100%', borderRadius: '12px' }}>
                <PeopleIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Better Coordination
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Keep all caregivers in sync with real-time updates and shared calendars.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, height: '100%', borderRadius: '12px' }}>
                <ScheduleIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Never Miss Again
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Smart reminders and conflict detection ensure you're always prepared.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, height: '100%', borderRadius: '12px' }}>
                <StarIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Premium Support
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Get priority support and early access to new features.
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>

        {/* FAQ Section */}
        <Box sx={{ mt: 8, mb: 4 }}>
          <Typography 
            variant="h4" 
            gutterBottom 
            sx={{ 
              textAlign: 'center', 
              mb: 4, 
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              letterSpacing: '-0.01em',
            }}
          >
            <HelpIcon sx={{ mr: 2, verticalAlign: 'middle' }} />
            Frequently Asked Questions
          </Typography>
          
          <Box sx={{ maxWidth: 800, mx: 'auto' }}>
            {faqData.map((faq) => (
              <Accordion
                key={faq.id}
                expanded={expandedFaq === faq.id}
                onChange={handleFaqChange(faq.id)}
                sx={{ 
                  mb: 2, 
                  borderRadius: '12px !important',
                  '&:before': { display: 'none' },
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }}
              >
                <AccordionSummary
                  expandIcon={<ExpandMoreIcon />}
                  sx={{ 
                    borderRadius: '12px',
                    '&.Mui-expanded': {
                      borderBottomLeftRadius: 0,
                      borderBottomRightRadius: 0
                    }
                  }}
                >
                  <Typography variant="h6" fontWeight="medium">
                    {faq.question}
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body1" sx={{ lineHeight: 1.7 }}>
                    {faq.answer}
                  </Typography>
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        </Box>

        {/* Security & Trust */}
        <Paper sx={{ p: 4, mt: 6, borderRadius: '16px', textAlign: 'center' }}>
          <SecurityIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
          <Typography 
            variant="h5" 
            gutterBottom 
            sx={{ 
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              letterSpacing: '-0.01em',
            }}
          >
            Secure & Trusted
          </Typography>
          <Typography variant="body1" paragraph sx={{ maxWidth: 600, mx: 'auto' }}>
            Your privacy and security are our top priorities. We use industry-standard encryption, 
            secure payment processing through PayPal, and never share your family data.
          </Typography>
          
          <Grid container spacing={2} justifyContent="center" sx={{ mt: 3 }}>
            <Grid item>
              <Chip label="🔒 SSL Encrypted" variant="outlined" />
            </Grid>
            <Grid item>
              <Chip label="💳 PayPal Secure" variant="outlined" />
            </Grid>
            <Grid item>
              <Chip label="🛡️ GDPR Compliant" variant="outlined" />
            </Grid>
            <Grid item>
              <Chip label="📧 24h Support" variant="outlined" />
            </Grid>
          </Grid>
        </Paper>

        {/* Contact Support */}
        <Alert severity="info" sx={{ mt: 4, borderRadius: '12px' }}>
          <Typography variant="body1">
            <strong>Still have questions?</strong> Contact our support team at{' '}
            <Button 
              variant="text" 
              href="mailto:support@kivity.app"
              sx={{ textDecoration: 'underline', p: 0, minWidth: 'auto' }}
            >
              support@kivity.app
            </Button>
            {' '}for personalized assistance.
          </Typography>
        </Alert>
      </Container>
    </Box>
  );
};

export default PremiumUpgrade; 