import React, { useState, useEffect } from 'react';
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
  TextField,
  InputAdornment,
  CircularProgress,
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
  ContentCopy as ContentCopyIcon,
  CardGiftcard as CardGiftcardIcon,
  CheckCircleOutline as CheckCircleOutlineIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import StripeButton from '../components/Payment/StripeButton';
import { hasFamilyAccess, hasFamilyPlusAccess, tierLabel } from '../utils/tierUtils';
import { ensureReferralCode } from '../services/userService';
import { getUserReferrals, ReferralStats } from '../services/referralService';

type CheckoutPlan = 'family' | 'family_plus' | null;

const PremiumUpgrade: React.FC = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, userProfile } = useAuth();
  const isDarkMode = theme.palette.mode === 'dark';
  const [expandedFaq, setExpandedFaq] = useState<string | false>(false);
  const [checkoutPlan, setCheckoutPlan] = useState<CheckoutPlan>(null);

  // Promo code state (lifted to avoid losing state on parent re-render inside dialog)
  const [promoCode, setPromoCode] = useState('');
  const [promoValidating, setPromoValidating] = useState(false);
  const [promoResult, setPromoResult] = useState<{ valid: boolean; discount?: string; error?: string } | null>(null);

  // Referral state
  const [userReferralCode, setUserReferralCode] = useState<string | null>(null);
  const [referralStats, setReferralStats] = useState<ReferralStats>({ total: 0, rewards: [] });
  const [referralCopied, setReferralCopied] = useState(false);
  const [storedReferralCode, setStoredReferralCode] = useState('');

  const handleFaqChange = (panel: string) => (_: React.SyntheticEvent, isExpanded: boolean) => {
    setExpandedFaq(isExpanded ? panel : false);
  };

  const currentTier = tierLabel(userProfile?.tier, userProfile?.isPremium);
  const isFamily = hasFamilyAccess(userProfile?.tier, userProfile?.isPremium);
  const isFamilyPlus = hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium);

  // Read ?ref= from URL on mount; store in localStorage
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref && ref.trim()) {
      localStorage.setItem('kivity_referral', ref.trim());
    }
    const stored = localStorage.getItem('kivity_referral') || '';
    setStoredReferralCode(stored);
  }, []);

  // Load referral code + stats for logged-in users
  useEffect(() => {
    if (!user?.uid) return;
    ensureReferralCode(user.uid)
      .then(setUserReferralCode)
      .catch((err: unknown) => console.error('[PremiumUpgrade] ensureReferralCode failed:', err));
    getUserReferrals(user.uid)
      .then(setReferralStats)
      .catch((err: unknown) => console.error('[PremiumUpgrade] getUserReferrals failed:', err));
  }, [user?.uid]);

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    setPromoValidating(true);
    setPromoResult(null);
    try {
      const response = await fetch(`/api/payments/validate-promo?code=${encodeURIComponent(promoCode.trim())}`);
      const data: { valid: boolean; discount?: string; error?: string } = await response.json();
      setPromoResult(data);
    } catch {
      setPromoResult({ valid: false, error: 'Failed to validate code' });
    } finally {
      setPromoValidating(false);
    }
  };

  const handleCloseDialog = () => {
    setCheckoutPlan(null);
    setPromoCode('');
    setPromoResult(null);
  };

  const handleCopyReferralLink = () => {
    const link = `https://kivity.app/register?ref=${userReferralCode}`;
    navigator.clipboard.writeText(link).then(() => {
      setReferralCopied(true);
      setTimeout(() => setReferralCopied(false), 2000);
    }).catch(() => {
      setReferralCopied(false);
    });
  };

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
        onClose={handleCloseDialog}
        maxWidth="xs"
        fullWidth
        disableScrollLock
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
          <IconButton onClick={handleCloseDialog} size="small" edge="end">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          {/* Promo / referral code input */}
          <Box sx={{ mb: 2 }}>
            <TextField
              label="Promo / referral code"
              value={promoCode}
              onChange={(e) => {
                setPromoCode(e.target.value);
                setPromoResult(null);
              }}
              onKeyDown={(e) => { if (e.key === 'Enter') handleApplyPromo(); }}
              size="small"
              fullWidth
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Button
                      size="small"
                      onClick={handleApplyPromo}
                      disabled={promoValidating || !promoCode.trim()}
                      sx={{ minWidth: 56, fontWeight: 700 }}
                    >
                      {promoValidating ? <CircularProgress size={14} /> : 'Apply'}
                    </Button>
                  </InputAdornment>
                ),
              }}
            />
            {promoResult && (
              <Box sx={{ mt: 0.75, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {promoResult.valid ? (
                  <>
                    <CheckCircleOutlineIcon sx={{ fontSize: '1rem', color: 'success.main' }} />
                    <Typography variant="caption" color="success.main" fontWeight={600}>
                      {promoResult.discount} applied
                    </Typography>
                  </>
                ) : (
                  <Typography variant="caption" color="error.main">
                    {promoResult.error || 'Invalid code'}
                  </Typography>
                )}
              </Box>
            )}
          </Box>

          {checkoutPlan !== null && (
            <StripeButton
              plan={checkoutPlan}
              promoCode={promoResult?.valid ? promoCode.trim() : ''}
              referralCode={storedReferralCode}
            />
          )}
        </DialogContent>
      </Dialog>
    );
  };

  // ── Referral Section ────────────────────────────────────────────────────────
  const ReferralSection = () => {
    if (!user) return null;

    const referralLink = userReferralCode
      ? `https://kivity.app/register?ref=${userReferralCode}`
      : null;

    // Tier-aware copy
    let heading = 'Refer friends — earn 1 month free per 2 referrals';
    let description = 'Share your link. When a friend upgrades, you earn credit. Every 2 referrals generates a reward code worth 1 month free on the Family plan.';
    let rewardsLabel = 'Your reward codes — use these at checkout:';

    if (isFamilyPlus) {
      heading = 'Refer friends — earn referral credits';
      description = 'Share Kivity with friends. Every 2 referrals earns you a referral credit. Your lifetime membership never needs renewing, so credits accumulate for future rewards.';
      rewardsLabel = 'Your earned rewards:';
    } else if (isFamily) {
      heading = 'Refer friends — add 1 month per 2 referrals';
      description = 'Share your link. Every 2 referrals automatically adds 1 month to your annual subscription — no action needed, your expiry date is extended directly.';
      rewardsLabel = 'Your earned rewards:';
    }

    // Parse reward display: EXT:YYYY-MM-DD = membership extended, CREDIT:lifetime = credit earned, else promo code
    const formatReward = (code: string): string => {
      if (code.startsWith('EXT:')) return `Membership extended to ${code.slice(4)}`;
      if (code.startsWith('CREDIT:')) return 'Referral credit earned';
      return code;
    };

    const isPromoCode = (code: string) => !code.startsWith('EXT:') && !code.startsWith('CREDIT:');

    return (
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          mb: 5,
          borderRadius: '16px',
          border: `1px solid ${alpha(theme.palette.primary.main, 0.3)}`,
          background: isDarkMode
            ? alpha(theme.palette.primary.main, 0.06)
            : alpha(theme.palette.primary.main, 0.04),
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <CardGiftcardIcon sx={{ color: 'primary.main' }} />
          <Typography variant="h6" fontWeight={700}>
            {heading}
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {description}
        </Typography>

        {referralLink ? (
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, alignItems: { sm: 'center' } }}>
            <TextField
              value={referralLink}
              size="small"
              fullWidth
              InputProps={{ readOnly: true }}
              sx={{ flexGrow: 1 }}
            />
            <Button
              variant="outlined"
              startIcon={referralCopied ? <CheckCircleOutlineIcon /> : <ContentCopyIcon />}
              onClick={handleCopyReferralLink}
              color={referralCopied ? 'success' : 'primary'}
              sx={{ whiteSpace: 'nowrap', minWidth: 120 }}
            >
              {referralCopied ? 'Copied!' : 'Copy Link'}
            </Button>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CircularProgress size={16} />
            <Typography variant="body2" color="text.secondary">Generating your referral link…</Typography>
          </Box>
        )}

        <Box sx={{ display: 'flex', gap: 3, mt: 2, flexWrap: 'wrap' }}>
          <Typography variant="body2" color="text.secondary">
            <strong>{referralStats.total}</strong> referral{referralStats.total !== 1 ? 's' : ''} completed
          </Typography>
          <Typography variant="body2" color="text.secondary">
            <strong>{referralStats.rewards.length}</strong> reward{referralStats.rewards.length !== 1 ? 's' : ''} earned
          </Typography>
        </Box>

        {referralStats.rewards.length > 0 && (
          <Box sx={{ mt: 1.5 }}>
            <Typography variant="body2" fontWeight={600} sx={{ mb: 0.75 }}>
              {rewardsLabel}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {referralStats.rewards.map((code) => (
                <Chip
                  key={code}
                  label={formatReward(code)}
                  size="small"
                  variant="outlined"
                  color="primary"
                  icon={<CardGiftcardIcon />}
                  onClick={() => isPromoCode(code) ? navigator.clipboard.writeText(code) : undefined}
                  sx={{
                    fontFamily: isPromoCode(code) ? 'monospace' : 'inherit',
                    fontWeight: 700,
                    cursor: isPromoCode(code) ? 'pointer' : 'default',
                  }}
                />
              ))}
            </Box>
          </Box>
        )}

        <Box sx={{ mt: 2 }}>
          <Button size="small" onClick={() => navigate('/referral')} sx={{ px: 0, textTransform: 'none' }}>
            Manage referrals →
          </Button>
        </Box>
      </Paper>
    );
  };

  // ── Already on Family+ ─────────────────────────────────────────────────────
  if (isFamilyPlus) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: '16px', mb: 4 }}>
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
        <ReferralSection />
      </Container>
    );
  }

  // ── Already on Family (yearly) — show upgrade to Family+ only ─────────────
  if (isFamily && !isFamilyPlus) {
    const nextBilling = userProfile?.nextBillingDate
      ? new Date(userProfile.nextBillingDate).toLocaleDateString('en-NZ', { year: 'numeric', month: 'long', day: 'numeric' })
      : null;

    return (
      <Box sx={{ bgcolor: isDarkMode ? 'transparent' : '#f5f5f5', minHeight: '100vh', py: 4 }}>
        <Container maxWidth="md">
          {/* Subscription status + expiry */}
          <Alert
            severity="success"
            sx={{ mb: 3, borderRadius: '12px', fontWeight: 500 }}
          >
            Your Family plan is active.{nextBilling ? ` Renews on: ${nextBilling}.` : ' Contact support@kivity.app for renewal details.'}
            {' '}Referrals add 1 month to your subscription automatically.
          </Alert>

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

          <Alert severity="info" sx={{ borderRadius: '12px', mb: 4 }}>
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

          <ReferralSection />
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
                  ].map(({ star, text }) => (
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
                  ].map(({ text, star }) => (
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

        {/* ── 3. REFERRAL SECTION ── */}
        <ReferralSection />

        {/* ── 4. KIVITY vs HARDWARE CALENDAR ── */}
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

        {/* ── 5. FAQ ── */}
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

        {/* ── 6. SECURITY & TRUST ── */}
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

        {/* ── 7. SUPPORT ── */}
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

      {/* Single checkout dialog */}
      <CheckoutDialog />
    </Box>
  );
};

export default PremiumUpgrade;
