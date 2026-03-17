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
  Cancel as CancelIcon,
  People as PeopleIcon,
  Star as StarIcon,
  ChildCare as ChildCareIcon,
  Schedule as ScheduleIcon,
  Support as SupportIcon,
  ExpandMore as ExpandMoreIcon,
  HelpOutline as HelpIcon,
  Security as SecurityIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import PayPalButton from '../components/Payment/PayPalButton';

const PremiumUpgrade: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, userProfile } = useAuth();
  const isDarkMode = theme.palette.mode === 'dark';
  const [expandedFaq, setExpandedFaq] = useState<string | false>(false);

  const handlePaymentSuccess = (details: { orderID: string; paymentID: string; status: string }) => {
    setTimeout(() => {
      window.location.reload();
    }, 2000);
  };

  const handlePaymentError = (error: unknown) => {
    console.error('Payment error:', error);
  };

  const handlePaymentCancel = () => {
    // intentional no-op
  };

  const handleFaqChange = (panel: string) => (_: React.SyntheticEvent, isExpanded: boolean) => {
    setExpandedFaq(isExpanded ? panel : false);
  };

  const faqData = [
    {
      id: 'pricing',
      question: 'How much does Premium cost?',
      answer: 'Premium costs just $6.99 NZD as a one-time payment. This is not a subscription — you pay once and get lifetime access to all premium features.'
    },
    {
      id: 'features',
      question: 'What features do I get with Premium?',
      answer: 'Premium includes unlimited children profiles (vs 2 in free), real-time co-parent coordination across households, ability to invite and collaborate with other caregivers, shared activity management, advanced conflict detection, and priority support. All other features like recurring activities, PDF exports, and batch operations are available to all users.'
    },
    {
      id: 'coparent',
      question: 'How does co-parent coordination work?',
      answer: "You can invite other caregivers (ex-partners, grandparents, etc.) to view and manage your children's schedules in real-time. Both parents see schedule changes instantly, coordinate pickup/drop-offs seamlessly, and stay synchronised across different households."
    },
    {
      id: 'vs-hardware',
      question: 'How does Kivity compare to hardware calendar devices?',
      answer: "Kivity is software-based, so you can access it anywhere on any device — no $200+ hardware purchase needed. More importantly, Kivity is built specifically for co-parenting families with real-time sync between households, which hardware solutions cannot provide. Plus, at a one-time $6.99 NZD vs $200–400, it's vastly more affordable."
    },
    {
      id: 'payment',
      question: 'Is the payment secure?',
      answer: 'Yes. We use PayPal for secure payment processing. Your financial information is never stored on our servers, and all transactions are encrypted.'
    },
    {
      id: 'activation',
      question: 'How quickly is Premium activated?',
      answer: "Premium features are activated instantly after successful payment. You'll see all premium features available immediately in your account."
    },
    {
      id: 'support',
      question: 'What if I need help or have issues?',
      answer: 'Premium users get priority support via email at support@kivity.app. We typically respond within 24 hours.'
    },
    {
      id: 'refund',
      question: 'Can I get a refund?',
      answer: "We offer a 30-day money-back guarantee. If you're not satisfied with Premium, contact us within 30 days for a full refund."
    },
    {
      id: 'family',
      question: 'Does Premium apply to my whole family?',
      answer: 'Yes. When you upgrade to Premium, all features apply to your account and any co-parents you invite.'
    }
  ];

  // Already-premium screen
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
      bgcolor: isDarkMode ? 'transparent' : '#f5f5f5',
      minHeight: '100vh',
      py: 4
    }}>
      <Container maxWidth="lg">

        {/* ── 1. HERO ── */}
        <Box sx={{ textAlign: 'center', mb: 5 }}>
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 800,
              mb: 1.5,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}
          >
            Upgrade to Premium
          </Typography>

          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 640, mx: 'auto', mb: 2.5 }}>
            The only calendar built for co-parenting families. Real-time sync across households.
          </Typography>

          {/* Price badge */}
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Chip
              label="$6.99 NZD"
              sx={{
                background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                color: '#fff',
                fontWeight: 800,
                fontSize: '1rem',
                height: 36,
                px: 1,
              }}
            />
            <Chip label="One-time" variant="outlined" sx={{ fontWeight: 600 }} />
            <Chip label="Lifetime Access" variant="outlined" sx={{ fontWeight: 600 }} />
          </Box>
        </Box>

        {/* ── 2. HARDWARE vs KIVITY COMPARISON CARDS ── */}
        <Box sx={{ mb: 5 }}>
          <Typography
            variant="h5"
            sx={{
              textAlign: 'center',
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              mb: 3,
            }}
          >
            Why Kivity vs Hardware Calendar Devices?
          </Typography>

          <Grid container spacing={3} alignItems="stretch">
            {/* Hardware card */}
            <Grid item xs={12} md={6}>
              <Card
                elevation={0}
                sx={{
                  height: '100%',
                  border: `2px solid ${alpha(theme.palette.warning.main, 0.4)}`,
                  bgcolor: isDarkMode
                    ? alpha(theme.palette.warning.main, 0.08)
                    : alpha(theme.palette.warning.light, 0.15),
                  borderRadius: '16px',
                }}
              >
                <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                      mb: 2.5,
                      color: 'warning.dark',
                      fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                    }}
                  >
                    Hardware Calendar Device
                  </Typography>
                  <List dense disablePadding>
                    {[
                      { icon: '❌', text: '$200–400 upfront cost' },
                      { icon: '⚠️', text: 'Stuck at home — not portable' },
                      { icon: '❌', text: 'No co-parenting across households' },
                      { icon: '❌', text: "Can't update remotely" },
                      { icon: '⚠️', text: 'Single household only' },
                      { icon: '❌', text: 'No real-time sync' },
                    ].map(({ icon, text }) => (
                      <ListItem key={text} disablePadding sx={{ py: 0.75 }}>
                        <ListItemIcon sx={{ minWidth: 32 }}>
                          <Typography>{icon}</Typography>
                        </ListItemIcon>
                        <ListItemText
                          primary={text}
                          primaryTypographyProps={{ variant: 'body2', color: 'text.secondary' }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>

            {/* Kivity card */}
            <Grid item xs={12} md={6}>
              <Card
                elevation={0}
                sx={{
                  height: '100%',
                  border: `2px solid ${alpha('#8B5CF6', 0.5)}`,
                  background: isDarkMode
                    ? 'linear-gradient(135deg, rgba(6,182,212,0.15) 0%, rgba(139,92,246,0.15) 100%)'
                    : 'linear-gradient(135deg, rgba(6,182,212,0.08) 0%, rgba(139,92,246,0.08) 100%)',
                  borderRadius: '16px',
                  position: 'relative',
                  overflow: 'visible',
                }}
              >
                <Chip
                  label="BEST VALUE"
                  size="small"
                  sx={{
                    position: 'absolute',
                    top: -12,
                    right: 16,
                    background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: '0.7rem',
                  }}
                />
                <CardContent sx={{ p: { xs: 3, md: 4 } }}>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                      mb: 2.5,
                      fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                      background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    Kivity — $6.99 one-time
                  </Typography>
                  <List dense disablePadding>
                    {[
                      'Works on devices you already own',
                      'Access anywhere — phone, tablet, computer',
                      'Co-parenting built-in with real-time sync',
                      'Both households see changes instantly',
                      'Lifetime access — no recurring fees',
                      'Invite co-parents, grandparents & caregivers',
                    ].map((text) => (
                      <ListItem key={text} disablePadding sx={{ py: 0.75 }}>
                        <ListItemIcon sx={{ minWidth: 32 }}>
                          <CheckCircleIcon sx={{ fontSize: '1.1rem', color: 'success.main' }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={text}
                          primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>

        {/* ── 3. FREE vs PREMIUM TABLE ── */}
        <Card
          elevation={0}
          sx={{
            maxWidth: 800,
            mx: 'auto',
            mb: 5,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: '16px',
            overflow: 'hidden',
          }}
        >
          <Box sx={{
            background: isDarkMode
              ? 'rgba(255, 255, 255, 0.05)'
              : 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
            p: 2,
            textAlign: 'center'
          }}>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 800,
                fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
                mb: 0.5,
              }}
            >
              Free vs Premium
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Choose the plan that's right for your family
            </Typography>
          </Box>

          <Grid container>
            {/* Free column */}
            <Grid item xs={12} md={6}>
              <Box sx={{
                p: { xs: 2, md: 3 },
                borderRight: { md: '1px solid' },
                borderColor: 'divider',
                height: '100%'
              }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                    Free Plan
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, my: 0.5 }}>
                    $0
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Forever free
                  </Typography>
                </Box>

                <List dense>
                  {[
                    { icon: 'warn', text: 'Up to 2 children only' },
                    { icon: 'check', text: 'Full activity management' },
                    { icon: 'check', text: 'Recurring activities & templates' },
                    { icon: 'check', text: 'Full calendar views & PDF export' },
                    { icon: 'check', text: 'Smart conflict detection' },
                    { icon: 'check', text: 'Batch operations & drag-drop' },
                    { icon: 'cancel', text: 'No co-parent sharing' },
                  ].map(({ icon, text }) => (
                    <ListItem key={text} disablePadding sx={{ py: 0.75 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        {icon === 'check' && <CheckCircleIcon color="success" sx={{ fontSize: '1.3rem' }} />}
                        {icon === 'cancel' && <CancelIcon color="error" sx={{ fontSize: '1.3rem' }} />}
                        {icon === 'warn' && <Typography color="warning.main">⚠️</Typography>}
                      </ListItemIcon>
                      <ListItemText
                        primary={text}
                        primaryTypographyProps={{
                          variant: 'body2',
                          color: icon === 'cancel' ? 'text.secondary' : 'text.primary',
                        }}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            </Grid>

            {/* Premium column */}
            <Grid item xs={12} md={6}>
              <Box sx={{
                p: { xs: 2, md: 3 },
                background: isDarkMode
                  ? 'linear-gradient(135deg, rgba(33,150,243,0.12) 0%, rgba(156,39,176,0.12) 100%)'
                  : 'linear-gradient(135deg, rgba(33,150,243,0.06) 0%, rgba(156,39,176,0.06) 100%)',
                height: '100%',
                position: 'relative',
              }}>
                <Chip
                  label="RECOMMENDED"
                  size="small"
                  sx={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    background: 'linear-gradient(45deg, #2196f3, #8e24aa)',
                    color: 'white',
                    fontWeight: 700,
                    fontSize: '0.65rem',
                    height: '22px',
                  }}
                />

                <Box sx={{ textAlign: 'center', mb: 3, mt: isMobile ? 3 : 0 }}>
                  <StarIcon sx={{ fontSize: 36, color: 'primary.main', mb: 0.5 }} />
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, color: 'primary.main', mb: 0.5 }}
                  >
                    Premium
                  </Typography>
                  <Box>
                    <Typography variant="h4" component="span" sx={{ fontWeight: 800, color: 'primary.main' }}>
                      $6.99
                    </Typography>
                    <Typography variant="body2" component="span" color="text.secondary" sx={{ ml: 0.5 }}>
                      NZD
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    One-time • Lifetime access
                  </Typography>
                </Box>

                <List dense>
                  {[
                    { star: false, text: 'Everything in Free tier' },
                    { star: true, text: 'Unlimited children profiles' },
                    { star: true, text: 'Co-parent coordination' },
                    { star: true, text: 'Invite co-parents to collaborate' },
                    { star: true, text: 'Shared activity management' },
                    { star: true, text: 'Cross-household synchronisation' },
                    { star: true, text: 'Priority support' },
                  ].map(({ star, text }) => (
                    <ListItem key={text} disablePadding sx={{ py: 0.75 }}>
                      <ListItemIcon sx={{ minWidth: 36, justifyContent: 'center' }}>
                        {star
                          ? <StarIcon sx={{ fontSize: '1.3rem', color: 'primary.main' }} />
                          : <CheckCircleIcon color="success" sx={{ fontSize: '1.3rem' }} />
                        }
                      </ListItemIcon>
                      <ListItemText
                        primary={text}
                        primaryTypographyProps={{
                          variant: 'body2',
                          fontWeight: star ? 600 : 500,
                          color: star ? 'primary.main' : 'text.primary',
                        }}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            </Grid>
          </Grid>
        </Card>

        {/* ── 4. PAYPAL CTA ── */}
        <Paper
          elevation={4}
          sx={{
            p: { xs: 3, md: 5 },
            mb: 6,
            borderRadius: '20px',
            maxWidth: 580,
            mx: 'auto',
            textAlign: 'center',
            background: isDarkMode
              ? 'linear-gradient(135deg, rgba(6,182,212,0.08) 0%, rgba(139,92,246,0.12) 100%)'
              : '#fff',
            border: `2px solid transparent`,
            backgroundClip: 'padding-box',
            position: 'relative',
            '&::before': {
              content: '""',
              position: 'absolute',
              inset: 0,
              borderRadius: '20px',
              padding: '2px',
              background: 'linear-gradient(135deg, #06B6D4, #8B5CF6, #EC4899)',
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              pointerEvents: 'none',
            },
          }}
        >
          <Typography
            variant="h5"
            sx={{
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              mb: 0.5,
            }}
          >
            Ready to Go Premium?
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            $6.99 NZD • One-time • Secure PayPal checkout
          </Typography>

          <PayPalButton
            amount={6.99}
            currency="NZD"
            onSuccess={handlePaymentSuccess}
            onError={handlePaymentError}
            onCancel={handlePaymentCancel}
          />

          <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
            Instant activation &nbsp;•&nbsp; Lifetime access &nbsp;•&nbsp; 30-day money-back guarantee
          </Typography>
        </Paper>

        {/* ── 5. WHY CHOOSE PREMIUM ── */}
        <Box sx={{ textAlign: 'center', mb: 6 }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 3 }}>
            Why Choose Premium?
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Paper elevation={0} sx={{ p: 3, height: '100%', borderRadius: '12px', border: '1px solid', borderColor: 'divider' }}>
                <PeopleIcon sx={{ fontSize: 44, color: 'primary.main', mb: 1.5 }} />
                <Typography variant="h6" gutterBottom fontWeight={700}>
                  Better Coordination
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Keep all caregivers in sync with real-time updates and shared calendars across households.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper elevation={0} sx={{ p: 3, height: '100%', borderRadius: '12px', border: '1px solid', borderColor: 'divider' }}>
                <ScheduleIcon sx={{ fontSize: 44, color: 'primary.main', mb: 1.5 }} />
                <Typography variant="h6" gutterBottom fontWeight={700}>
                  Never Miss Again
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Smart reminders and conflict detection ensure you're always prepared and on time.
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper elevation={0} sx={{ p: 3, height: '100%', borderRadius: '12px', border: '1px solid', borderColor: 'divider' }}>
                <StarIcon sx={{ fontSize: 44, color: 'primary.main', mb: 1.5 }} />
                <Typography variant="h6" gutterBottom fontWeight={700}>
                  Premium Support
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Priority response within 24 hours and early access to new features.
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>

        {/* ── 6. FAQ ── */}
        <Box sx={{ mb: 6 }}>
          <Typography
            variant="h4"
            sx={{
              textAlign: 'center',
              mb: 4,
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
              letterSpacing: '-0.01em',
            }}
          >
            <HelpIcon sx={{ mr: 1.5, verticalAlign: 'middle' }} />
            Frequently Asked Questions
          </Typography>

          <Box sx={{ maxWidth: 800, mx: 'auto' }}>
            {faqData.map((faq) => (
              <Accordion
                key={faq.id}
                expanded={expandedFaq === faq.id}
                onChange={handleFaqChange(faq.id)}
                elevation={0}
                sx={{
                  mb: 1.5,
                  borderRadius: '12px !important',
                  border: '1px solid',
                  borderColor: 'divider',
                  '&:before': { display: 'none' },
                }}
              >
                <AccordionSummary
                  expandIcon={<ExpandMoreIcon />}
                  sx={{ borderRadius: '12px' }}
                >
                  <Typography variant="body1" fontWeight={600}>
                    {faq.question}
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                    {faq.answer}
                  </Typography>
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        </Box>

        {/* ── 7. SECURITY & TRUST ── */}
        <Paper elevation={0} sx={{ p: 4, mb: 4, borderRadius: '16px', textAlign: 'center', border: '1px solid', borderColor: 'divider' }}>
          <SecurityIcon sx={{ fontSize: 52, color: 'primary.main', mb: 1.5 }} />
          <Typography
            variant="h5"
            gutterBottom
            sx={{ fontWeight: 800, fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif' }}
          >
            Secure & Trusted
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph sx={{ maxWidth: 560, mx: 'auto' }}>
            Your privacy and security are our top priorities. Industry-standard encryption,
            secure payment processing through PayPal, and your family data is never shared.
          </Typography>

          <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', flexWrap: 'wrap', mt: 2 }}>
            <Chip label="SSL Encrypted" variant="outlined" size="small" />
            <Chip label="PayPal Secure" variant="outlined" size="small" />
            <Chip label="GDPR Compliant" variant="outlined" size="small" />
            <Chip label="24h Support" variant="outlined" size="small" />
          </Box>
        </Paper>

        {/* ── 8. SUPPORT CONTACT ── */}
        <Alert severity="info" sx={{ borderRadius: '12px' }}>
          <Typography variant="body2">
            <strong>Still have questions?</strong> Contact our support team at{' '}
            <Button
              variant="text"
              component="a"
              href="mailto:support@kivity.app"
              size="small"
              sx={{ textDecoration: 'underline', p: 0, minWidth: 'auto', verticalAlign: 'baseline' }}
            >
              support@kivity.app
            </Button>
            {' '}for personalised assistance.
          </Typography>
        </Alert>

      </Container>
    </Box>
  );
};

export default PremiumUpgrade;
