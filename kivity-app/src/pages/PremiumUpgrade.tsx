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
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Star as StarIcon,
  ExpandMore as ExpandMoreIcon,
  HelpOutline as HelpIcon,
  Security as SecurityIcon,
  AutoAwesome as AutoAwesomeIcon,
  Close as CloseIcon,
  Devices as DevicesIcon,
  DeviceHub as DeviceHubIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import StripeButton from '../components/Payment/StripeButton';
import { hasFamilyAccess, hasFamilyPlusAccess, tierLabel } from '../utils/tierUtils';

type CheckoutPlan = 'family' | 'family_plus' | null;

const PremiumUpgrade: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, userProfile } = useAuth();
  const isDarkMode = theme.palette.mode === 'dark';
  const [expandedFaq, setExpandedFaq] = useState<string | false>(false);
  const [checkoutPlan, setCheckoutPlan] = useState<CheckoutPlan>(null);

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
      answer:
        'Three plans: Starter (free, forever), Family ($6.99 NZD/year — unlimited children and co-parent coordination), and Family+ ($19.99 NZD one-time — lifetime access to everything including Chores, Messages, and Grocery).',
    },
    {
      id: 'grandfather',
      question: 'I already paid — what happens to my account?',
      answer:
        'You are grandfathered as a Family+ member with lifetime access to all features. No action needed — your account is fully unlocked.',
    },
    {
      id: 'coparent',
      question: 'How does co-parent coordination work?',
      answer:
        "On the Family or Family+ plan, you invite co-parents to share your children's schedules. Both households see changes instantly — pickups, drop-offs, activities — all in sync, across devices.",
    },
    {
      id: 'vs-hardware',
      question: 'How is Kivity different from a hardware family calendar?',
      answer:
        'Hardware calendars are static and single-location — one device on your wall, no remote updates, no co-parenting across households. Kivity lives on devices you already own, syncs in real-time, and works across households. Starting at $6.99/year vs $200–400 upfront for hardware.',
    },
    {
      id: 'payment',
      question: 'Is the payment secure?',
      answer:
        'Yes. All payments are processed by Stripe — card, Apple Pay, and Google Pay are supported. Your financial information is never stored on Kivity servers.',
    },
    {
      id: 'activation',
      question: 'How quickly is my plan activated?',
      answer:
        'Instantly. Family+ one-time is activated on payment completion. Family subscription is activated the moment Stripe confirms your subscription.',
    },
    {
      id: 'cancel',
      question: 'Can I cancel the Family yearly subscription?',
      answer:
        'Yes — email support@kivity.app to cancel anytime. Access continues until the end of your current billing period.',
    },
    {
      id: 'refund',
      question: 'Can I get a refund?',
      answer:
        '30-day money-back guarantee. Email support@kivity.app within 30 days for a full refund.',
    },
  ];

  // ── Checkout Dialog ─────────────────────────────────────────────────────────
  const CheckoutDialog = () => {
    const isSubscription = checkoutPlan === 'family';
    const planLabel = isSubscription ? 'Family' : 'Family+';
    const priceLabel = isSubscription ? '$6.99 NZD / year' : '$19.99 NZD — one-time';

    return (
      <Dialog
        open={checkoutPlan !== null}
        onClose={() => setCheckoutPlan(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '20px', p: 1 } }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
          <Box>
            <Typography variant="h6" fontWeight={800}>
              {planLabel}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {priceLabel}
            </Typography>
          </Box>
          <IconButton onClick={() => setCheckoutPlan(null)} size="small" edge="end">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          {checkoutPlan !== null && (
            <StripeButton plan={checkoutPlan} />
          )}
        </DialogContent>
      </Dialog>
    );
  };

  // ── Already on Family+ ─────────────────────────────────────────────────────
  if (isFamilyPlus) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: '16px' }}>
          <AutoAwesomeIcon sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
          <Typography variant="h4" gutterBottom fontWeight={800}>
            You're on Family+
          </Typography>
          <Chip
            label="Family+ — Lifetime Access"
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
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 480, mx: 'auto' }}>
            You have lifetime access to every Kivity feature — Chores, Messages, Grocery, unlimited children, and co-parent coordination.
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

  // ── Already on Family (yearly) — show upgrade to Family+ only ─────────────
  if (isFamily && !isFamilyPlus) {
    return (
      <Box sx={{ bgcolor: isDarkMode ? 'transparent' : '#f5f5f5', minHeight: '100vh', py: 4 }}>
        <Container maxWidth="md">
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Chip label="Currently on Family Plan" color="primary" sx={{ fontWeight: 700, mb: 2 }} />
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
              Add Chores, Messages, and Grocery to your plan — one-time payment, lifetime access.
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
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>
                  Family+
                </Typography>
                <Box>
                  <Typography variant="h3" component="span" sx={{ fontWeight: 900, color: 'primary.main' }}>
                    $19.99
                  </Typography>
                  <Typography variant="body1" component="span" color="text.secondary" sx={{ ml: 0.5 }}>
                    NZD — one-time
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  Pay once. Keep forever.
                </Typography>
              </Box>

              <List dense>
                {[
                  'Everything in your Family plan',
                  'Chores management',
                  'Family messaging',
                  'Grocery lists & meal planning',
                  'All future Family+ features',
                  'No annual renewal — ever',
                ].map((text) => (
                  <ListItem key={text} disablePadding sx={{ py: 0.5 }}>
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

              <Button
                variant="contained"
                fullWidth
                size="large"
                onClick={() => setCheckoutPlan('family_plus')}
                sx={{
                  mt: 3,
                  borderRadius: '12px',
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                  '&:hover': { background: 'linear-gradient(135deg, #0891B2, #7C3AED)' },
                }}
              >
                Upgrade to Family+ — $19.99 NZD
              </Button>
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

        <CheckoutDialog />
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
            Simple, Honest Pricing
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 560, mx: 'auto' }}>
            Start free. Upgrade when co-parenting or extra features matter to you.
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
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                    Starter
                  </Typography>
                  <Box>
                    <Typography variant="h3" component="span" sx={{ fontWeight: 900 }}>
                      $0
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    Free, forever
                  </Typography>
                </Box>

                <List dense sx={{ flexGrow: 1 }}>
                  {[
                    { ok: true, text: 'Up to 2 children' },
                    { ok: true, text: 'Full activity management' },
                    { ok: true, text: 'Recurring activities & templates' },
                    { ok: true, text: 'Calendar views & PDF export' },
                    { ok: true, text: 'Smart conflict detection' },
                    { ok: false, text: 'Co-parent sharing' },
                    { ok: false, text: 'Chores / Messages / Grocery' },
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
                          color: ok ? 'text.primary' : 'text.disabled',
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
                  Your Current Plan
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
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5, color: 'primary.main' }}>
                    Family
                  </Typography>
                  <Box>
                    <Typography variant="h3" component="span" sx={{ fontWeight: 900, color: 'primary.main' }}>
                      $6.99
                    </Typography>
                    <Typography variant="body2" component="span" color="text.secondary" sx={{ ml: 0.5 }}>
                      NZD / year
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    Renews annually · cancel anytime
                  </Typography>
                </Box>

                <List dense sx={{ flexGrow: 1 }}>
                  {[
                    { star: false, text: 'Everything in Starter' },
                    { star: true, text: 'Unlimited children' },
                    { star: true, text: 'Co-parent coordination' },
                    { star: true, text: 'Invite co-parents to collaborate' },
                    { star: true, text: 'Shared activity management' },
                    { star: true, text: 'Cross-household real-time sync' },
                    { star: true, text: 'Priority support' },
                  ].map(({ star, text }, i) => (
                    <ListItem key={text} disablePadding sx={{ py: 0.6 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        {star
                          ? <StarIcon sx={{ fontSize: '1.1rem', color: 'primary.main' }} />
                          : <CheckCircleIcon color="success" sx={{ fontSize: '1.1rem' }} />}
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

                <Button
                  variant="contained"
                  fullWidth
                  size="large"
                  onClick={() => setCheckoutPlan('family')}
                  sx={{ mt: 3, borderRadius: '10px', fontWeight: 700 }}
                >
                  Get Family — $6.99 / year
                </Button>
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
                  <Typography variant="body2" color="text.secondary">
                    Pay once. Keep forever.
                  </Typography>
                </Box>

                <List dense sx={{ flexGrow: 1 }}>
                  {[
                    { text: 'Everything in Family plan', star: false },
                    { text: 'Chores management', star: true },
                    { text: 'Family messaging', star: true },
                    { text: 'Grocery lists & meal planning', star: true },
                    { text: 'All future Family+ features', star: true },
                    { text: 'No annual renewal — ever', star: true },
                  ].map(({ text, star }, i) => (
                    <ListItem key={text} disablePadding sx={{ py: 0.6 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        {star
                          ? <AutoAwesomeIcon sx={{ fontSize: '1.1rem', color: '#8B5CF6' }} />
                          : <CheckCircleIcon color="success" sx={{ fontSize: '1.1rem' }} />}
                      </ListItemIcon>
                      <ListItemText
                        primary={text}
                        primaryTypographyProps={{
                          variant: 'body2',
                          fontWeight: star ? 600 : 500,
                        }}
                      />
                    </ListItem>
                  ))}
                </List>

                <Button
                  variant="contained"
                  fullWidth
                  size="large"
                  onClick={() => setCheckoutPlan('family_plus')}
                  sx={{
                    mt: 3,
                    borderRadius: '10px',
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                    '&:hover': { background: 'linear-gradient(135deg, #0891B2, #7C3AED)' },
                  }}
                >
                  Get Family+ — $19.99 one-time
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* ── 3. KIVITY vs HARDWARE CALENDAR ── */}
        <Box sx={{ mb: 5 }}>
          <Typography variant="h5" sx={{ textAlign: 'center', fontWeight: 800, mb: 1 }}>
            Kivity vs. a Physical Family Calendar
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 3 }}>
            Hardware calendar devices sound convenient — until you try to use them across two households.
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
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
                    <DevicesIcon sx={{ color: 'warning.dark' }} />
                    <Typography variant="h6" sx={{ fontWeight: 700, color: 'warning.dark' }}>
                      Hardware Calendar Device
                    </Typography>
                  </Box>
                  <List dense disablePadding>
                    {[
                      { icon: '❌', text: '$200–400 upfront cost' },
                      { icon: '⚠️', text: 'Tied to one location — not portable' },
                      { icon: '❌', text: 'No co-parenting across two households' },
                      { icon: '❌', text: "Can't update from work or school pickup" },
                      { icon: '❌', text: 'No real-time sync between parents' },
                      { icon: '⚠️', text: 'Becomes obsolete — no software updates' },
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
                  label="FROM $6.99 / YEAR"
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
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
                    <DeviceHubIcon
                      sx={{
                        background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    />
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      Kivity — works on devices you own
                    </Typography>
                  </Box>
                  <List dense disablePadding>
                    {[
                      'No hardware to buy — phone, tablet, or computer',
                      'Update from anywhere, any time',
                      'Both households see changes the moment they happen',
                      'Co-parent coordination built in from day one',
                      'Invite co-parents, grandparents, and caregivers',
                      'New features added continuously — no hardware upgrades',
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
            Common Questions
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
        <Paper
          elevation={0}
          sx={{ p: 4, mb: 4, borderRadius: '16px', textAlign: 'center', border: '1px solid', borderColor: 'divider' }}
        >
          <SecurityIcon sx={{ fontSize: 52, color: 'primary.main', mb: 1.5 }} />
          <Typography variant="h5" gutterBottom sx={{ fontWeight: 800 }}>
            Secure & Private
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph sx={{ maxWidth: 560, mx: 'auto' }}>
            SSL encryption, Stripe secure checkout, GDPR compliant. Your family's data is never shared or sold.
          </Typography>
          <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center', flexWrap: 'wrap', mt: 2 }}>
            <Chip label="SSL Encrypted" variant="outlined" size="small" />
            <Chip label="Stripe Secure" variant="outlined" size="small" />
            <Chip label="GDPR Compliant" variant="outlined" size="small" />
            <Chip label="30-day Guarantee" variant="outlined" size="small" />
          </Box>
        </Paper>

        {/* ── 6. SUPPORT ── */}
        <Alert severity="info" sx={{ borderRadius: '12px' }}>
          <Typography variant="body2">
            <strong>Questions?</strong> Email{' '}
            <Button
              variant="text"
              component="a"
              href="mailto:support@kivity.app"
              size="small"
              sx={{ textDecoration: 'underline', p: 0, minWidth: 'auto', verticalAlign: 'baseline' }}
            >
              support@kivity.app
            </Button>
            {' '}— we're happy to help.
          </Typography>
        </Alert>

      </Container>

      {/* Single checkout dialog — only ONE PayPalScriptProvider mounts at a time */}
      <CheckoutDialog />
    </Box>
  );
};

export default PremiumUpgrade;
