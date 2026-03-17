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
  Chip,
  alpha,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
  Divider,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  People as PeopleIcon,
  Star as StarIcon,
  ChildCare as ChildCareIcon,
  Schedule as ScheduleIcon,
  ExpandMore as ExpandMoreIcon,
  HelpOutline as HelpIcon,
  Security as SecurityIcon,
  AutoAwesome as AutoAwesomeIcon,
  Lock as LockIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import PayPalButton from '../components/Payment/PayPalButton';
import { hasFamilyAccess, hasFamilyPlusAccess, tierLabel } from '../utils/tierUtils';

const PremiumUpgrade: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, userProfile } = useAuth();
  const isDarkMode = theme.palette.mode === 'dark';
  const [expandedFaq, setExpandedFaq] = useState<string | false>(false);

  const handleFaqChange = (panel: string) => (_: React.SyntheticEvent, isExpanded: boolean) => {
    setExpandedFaq(isExpanded ? panel : false);
  };

  const currentTier = tierLabel(userProfile?.tier, userProfile?.isPremium);
  const isFamily = hasFamilyAccess(userProfile?.tier, userProfile?.isPremium);
  const isFamilyPlus = hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium);

  const faqData = [
    {
      id: 'pricing',
      question: 'What plans does Kivity offer?',
      answer: 'Kivity has three plans: Starter (free forever), Family ($6.99 NZD/year, recurring subscription with unlimited children and co-parent features), and Family+ ($19.99 NZD one-time, lifetime access to everything including Chores, Messages, and Grocery).',
    },
    {
      id: 'grandfather',
      question: 'I already paid $6.99 — what happens to my account?',
      answer: 'You are grandfathered in as a Family+ member with lifetime access to all features. No action needed — your account already has full access.',
    },
    {
      id: 'coparent',
      question: 'How does co-parent coordination work?',
      answer: "On the Family or Family+ plan, you can invite co-parents to share and manage your children's schedules in real-time. Both households see changes instantly, coordinate pickups/drop-offs, and stay synchronised.",
    },
    {
      id: 'vs-hardware',
      question: 'How does Kivity compare to hardware calendar devices?',
      answer: 'Kivity works on devices you already own with no $200–400 upfront hardware cost. It offers real-time sync across households — something hardware solutions cannot do.',
    },
    {
      id: 'payment',
      question: 'Is the payment secure?',
      answer: 'Yes. All payments are processed through PayPal. Your financial information is never stored on our servers.',
    },
    {
      id: 'activation',
      question: 'How quickly is my plan activated?',
      answer: 'Instantly after payment. Family+ one-time is activated on capture. Family subscription is activated when PayPal confirms your subscription.',
    },
    {
      id: 'cancel',
      question: 'Can I cancel the Family yearly subscription?',
      answer: 'Yes, you can cancel anytime through PayPal. Your access continues until the end of your billing period.',
    },
    {
      id: 'refund',
      question: 'Can I get a refund?',
      answer: 'We offer a 30-day money-back guarantee. Contact support@kivity.app within 30 days for a full refund.',
    },
  ];

  // ── Already on Family+ ─────────────────────────────────────────────────────
  if (isFamilyPlus) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: '16px' }}>
          <AutoAwesomeIcon sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
          <Typography variant="h4" gutterBottom>
            You're on Family+!
          </Typography>
          <Chip
            label="Family+ — All Features"
            sx={{
              background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
              color: '#fff',
              fontWeight: 800,
              fontSize: '1rem',
              height: 36,
              px: 1,
              mb: 3,
            }}
          />
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            You have lifetime access to every Kivity feature including Chores, Messages, Grocery, unlimited children, and co-parent coordination.
          </Typography>
          <Button variant="contained" onClick={() => navigate('/children')} sx={{ mr: 2, borderRadius: '12px' }}>
            Manage Children
          </Button>
          <Button variant="outlined" onClick={() => navigate('/dashboard')} sx={{ borderRadius: '12px' }}>
            Go to Dashboard
          </Button>
        </Paper>
      </Container>
    );
  }

  // ── Already on Family (yearly subscription) — show upgrade to Family+ ─────
  if (isFamily && !isFamilyPlus) {
    return (
      <Box sx={{ bgcolor: isDarkMode ? 'transparent' : '#f5f5f5', minHeight: '100vh', py: 4 }}>
        <Container maxWidth="md">
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Chip
              label="Currently on Family Plan"
              color="primary"
              sx={{ fontWeight: 700, mb: 2 }}
            />
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                mb: 1.5,
                background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Upgrade to Family+
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 560, mx: 'auto' }}>
              Get lifetime access to Chores, Messages, Grocery, and everything in your Family plan — all for a single one-time payment.
            </Typography>
          </Box>

          <Card
            elevation={0}
            sx={{
              border: `2px solid ${alpha('#8B5CF6', 0.5)}`,
              borderRadius: '20px',
              background: isDarkMode
                ? 'linear-gradient(135deg, rgba(6,182,212,0.1) 0%, rgba(139,92,246,0.15) 100%)'
                : 'linear-gradient(135deg, rgba(6,182,212,0.06) 0%, rgba(139,92,246,0.08) 100%)',
              maxWidth: 520,
              mx: 'auto',
              mb: 4,
            }}
          >
            <CardContent sx={{ p: { xs: 3, md: 4 } }}>
              <Box sx={{ textAlign: 'center', mb: 3 }}>
                <AutoAwesomeIcon sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Family+</Typography>
                <Box>
                  <Typography variant="h3" component="span" sx={{ fontWeight: 900, color: 'primary.main' }}>
                    $19.99
                  </Typography>
                  <Typography variant="body1" component="span" color="text.secondary" sx={{ ml: 0.5 }}>
                    NZD — one-time
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">Lifetime access</Typography>
              </Box>

              <List dense>
                {[
                  'Everything in your Family plan',
                  'Chores management',
                  'Family messaging',
                  'Grocery lists & meal planning',
                  'All future Family+ features',
                  'Lifetime — no annual renewal',
                ].map((text) => (
                  <ListItem key={text} disablePadding sx={{ py: 0.5 }}>
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <CheckCircleIcon sx={{ fontSize: '1.1rem', color: 'success.main' }} />
                    </ListItemIcon>
                    <ListItemText primary={text} primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }} />
                  </ListItem>
                ))}
              </List>

              <Box sx={{ mt: 3 }}>
                <PayPalButton
                  amount={19.99}
                  currency="NZD"
                  mode="one_time"
                />
              </Box>
            </CardContent>
          </Card>

          <Alert severity="info" sx={{ borderRadius: '12px' }}>
            Questions? Contact{' '}
            <Button
              variant="text"
              component="a"
              href="mailto:support@kivity.app"
              size="small"
              sx={{ p: 0, minWidth: 'auto', verticalAlign: 'baseline', textDecoration: 'underline' }}
            >
              support@kivity.app
            </Button>
          </Alert>
        </Container>
      </Box>
    );
  }

  // ── Starter (free) — full 3-tier pricing page ──────────────────────────────
  return (
    <Box sx={{ bgcolor: isDarkMode ? 'transparent' : '#f5f5f5', minHeight: '100vh', py: 4 }}>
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
            Plans & Pricing
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
            The only calendar built for co-parenting families. Start free, upgrade when you're ready.
          </Typography>
        </Box>

        {/* ── 2. 3-TIER PRICING CARDS ── */}
        <Grid container spacing={3} alignItems="stretch" sx={{ mb: 5 }}>

          {/* Starter */}
          <Grid item xs={12} md={4}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '20px',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <CardContent sx={{ p: { xs: 3, md: 4 }, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Starter</Typography>
                  <Box>
                    <Typography variant="h3" component="span" sx={{ fontWeight: 900 }}>$0</Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">Forever free</Typography>
                </Box>

                <List dense sx={{ flexGrow: 1 }}>
                  {[
                    { ok: true, text: 'Up to 2 children' },
                    { ok: true, text: 'Full activity management' },
                    { ok: true, text: 'Recurring activities & templates' },
                    { ok: true, text: 'Full calendar views & PDF export' },
                    { ok: true, text: 'Smart conflict detection' },
                    { ok: false, text: 'No co-parent sharing' },
                    { ok: false, text: 'No Chores / Messages / Grocery' },
                  ].map(({ ok, text }) => (
                    <ListItem key={text} disablePadding sx={{ py: 0.6 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        {ok
                          ? <CheckCircleIcon color="success" sx={{ fontSize: '1.1rem' }} />
                          : <CancelIcon color="error" sx={{ fontSize: '1.1rem' }} />}
                      </ListItemIcon>
                      <ListItemText
                        primary={text}
                        primaryTypographyProps={{
                          variant: 'body2',
                          color: ok ? 'text.primary' : 'text.secondary',
                        }}
                      />
                    </ListItem>
                  ))}
                </List>

                <Button
                  variant="outlined"
                  fullWidth
                  disabled
                  sx={{ mt: 3, borderRadius: '10px' }}
                >
                  Current Plan
                </Button>
              </CardContent>
            </Card>
          </Grid>

          {/* Family */}
          <Grid item xs={12} md={4}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                border: `2px solid ${theme.palette.primary.main}`,
                borderRadius: '20px',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                overflow: 'visible',
              }}
            >
              <Chip
                label="MOST POPULAR"
                size="small"
                sx={{
                  position: 'absolute',
                  top: -14,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: theme.palette.primary.main,
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.7rem',
                }}
              />
              <CardContent sx={{ p: { xs: 3, md: 4 }, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5, color: 'primary.main' }}>Family</Typography>
                  <Box>
                    <Typography variant="h3" component="span" sx={{ fontWeight: 900, color: 'primary.main' }}>
                      $6.99
                    </Typography>
                    <Typography variant="body2" component="span" color="text.secondary" sx={{ ml: 0.5 }}>
                      NZD / year
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">Billed annually via PayPal</Typography>
                </Box>

                <List dense sx={{ flexGrow: 1 }}>
                  {[
                    'Everything in Starter',
                    'Unlimited children',
                    'Co-parent coordination',
                    'Invite co-parents to collaborate',
                    'Shared activity management',
                    'Cross-household sync',
                    'Priority support',
                  ].map((text, i) => (
                    <ListItem key={text} disablePadding sx={{ py: 0.6 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        {i === 0
                          ? <CheckCircleIcon color="success" sx={{ fontSize: '1.1rem' }} />
                          : <StarIcon sx={{ fontSize: '1.1rem', color: 'primary.main' }} />}
                      </ListItemIcon>
                      <ListItemText
                        primary={text}
                        primaryTypographyProps={{
                          variant: 'body2',
                          fontWeight: i > 0 ? 600 : 500,
                          color: i > 0 ? 'primary.main' : 'text.primary',
                        }}
                      />
                    </ListItem>
                  ))}
                </List>

                <Box sx={{ mt: 3 }}>
                  <PayPalButton
                    amount={6.99}
                    currency="NZD"
                    mode="subscription"
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Family+ */}
          <Grid item xs={12} md={4}>
            <Card
              elevation={0}
              sx={{
                height: '100%',
                border: `2px solid ${alpha('#8B5CF6', 0.6)}`,
                borderRadius: '20px',
                background: isDarkMode
                  ? 'linear-gradient(135deg, rgba(6,182,212,0.08) 0%, rgba(139,92,246,0.12) 100%)'
                  : 'linear-gradient(135deg, rgba(6,182,212,0.04) 0%, rgba(139,92,246,0.06) 100%)',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                overflow: 'visible',
              }}
            >
              <Chip
                label="BEST VALUE"
                size="small"
                sx={{
                  position: 'absolute',
                  top: -14,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.7rem',
                }}
              />
              <CardContent sx={{ p: { xs: 3, md: 4 }, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ mb: 3 }}>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 700,
                      mb: 0.5,
                      background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    Family+
                  </Typography>
                  <Box>
                    <Typography
                      variant="h3"
                      component="span"
                      sx={{
                        fontWeight: 900,
                        background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      $19.99
                    </Typography>
                    <Typography variant="body2" component="span" color="text.secondary" sx={{ ml: 0.5 }}>
                      NZD — one-time
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">Lifetime access, pay once</Typography>
                </Box>

                <List dense sx={{ flexGrow: 1 }}>
                  {[
                    'Everything in Family plan',
                    'Chores management',
                    'Family messaging',
                    'Grocery lists & meal planning',
                    'All future Family+ features',
                    'Lifetime — no annual renewal',
                  ].map((text, i) => (
                    <ListItem key={text} disablePadding sx={{ py: 0.6 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        {i === 0
                          ? <CheckCircleIcon color="success" sx={{ fontSize: '1.1rem' }} />
                          : <AutoAwesomeIcon sx={{ fontSize: '1.1rem', color: '#8B5CF6' }} />}
                      </ListItemIcon>
                      <ListItemText
                        primary={text}
                        primaryTypographyProps={{
                          variant: 'body2',
                          fontWeight: i > 0 ? 600 : 500,
                        }}
                      />
                    </ListItem>
                  ))}
                </List>

                <Box sx={{ mt: 3 }}>
                  <PayPalButton
                    amount={19.99}
                    currency="NZD"
                    mode="one_time"
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* ── 3. HARDWARE vs KIVITY ── */}
        <Box sx={{ mb: 5 }}>
          <Typography variant="h5" sx={{ textAlign: 'center', fontWeight: 800, mb: 3 }}>
            Why Kivity vs Hardware Calendar Devices?
          </Typography>

          <Grid container spacing={3} alignItems="stretch">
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
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 2.5, color: 'warning.dark' }}>
                    Hardware Calendar Device
                  </Typography>
                  <List dense disablePadding>
                    {[
                      { icon: '❌', text: '$200–400 upfront cost' },
                      { icon: '⚠️', text: 'Stuck at home — not portable' },
                      { icon: '❌', text: 'No co-parenting across households' },
                      { icon: '❌', text: "Can't update remotely" },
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

            <Grid item xs={12} md={6}>
              <Card
                elevation={0}
                sx={{
                  height: '100%',
                  border: `2px solid ${alpha('#8B5CF6', 0.5)}`,
                  background: isDarkMode
                    ? 'linear-gradient(135deg, rgba(6,182,212,0.1) 0%, rgba(139,92,246,0.12) 100%)'
                    : 'linear-gradient(135deg, rgba(6,182,212,0.06) 0%, rgba(139,92,246,0.06) 100%)',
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
                      background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    Kivity — from $6.99/year
                  </Typography>
                  <List dense disablePadding>
                    {[
                      'Works on devices you already own',
                      'Access anywhere — phone, tablet, computer',
                      'Co-parenting built-in with real-time sync',
                      'Both households see changes instantly',
                      'Family plan from just $6.99/year',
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

        {/* ── 4. FAQ ── */}
        <Box sx={{ mb: 6 }}>
          <Typography
            variant="h4"
            sx={{
              textAlign: 'center',
              mb: 4,
              fontWeight: 800,
              fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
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
                <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ borderRadius: '12px' }}>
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

        {/* ── 5. SECURITY & TRUST ── */}
        <Paper elevation={0} sx={{ p: 4, mb: 4, borderRadius: '16px', textAlign: 'center', border: '1px solid', borderColor: 'divider' }}>
          <SecurityIcon sx={{ fontSize: 52, color: 'primary.main', mb: 1.5 }} />
          <Typography variant="h5" gutterBottom sx={{ fontWeight: 800 }}>
            Secure & Trusted
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph sx={{ maxWidth: 560, mx: 'auto' }}>
            SSL encryption, PayPal secure checkout, GDPR compliant. Your family's data is never shared.
          </Typography>
          <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', flexWrap: 'wrap', mt: 2 }}>
            <Chip label="SSL Encrypted" variant="outlined" size="small" />
            <Chip label="PayPal Secure" variant="outlined" size="small" />
            <Chip label="GDPR Compliant" variant="outlined" size="small" />
            <Chip label="30-day Guarantee" variant="outlined" size="small" />
          </Box>
        </Paper>

        {/* ── 6. SUPPORT ── */}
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
