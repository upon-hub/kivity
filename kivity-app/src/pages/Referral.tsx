import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  Paper,
  Chip,
  Alert,
  CircularProgress,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Stack,
  useTheme,
  useMediaQuery,
  alpha,
} from '@mui/material';
import {
  CardGiftcard as CardGiftcardIcon,
  ContentCopy as ContentCopyIcon,
  Share as ShareIcon,
  CheckCircleOutline as CheckCircleOutlineIcon,
  Close as CloseIcon,
  QrCode as QrCodeIcon,
  AutoAwesome as AutoAwesomeIcon,
} from '@mui/icons-material';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { hasFamilyPlusAccess } from '../utils/tierUtils';
import { ensureReferralCode } from '../services/userService';
import { getUserReferrals, countMyReferrals, ReferralStats } from '../services/referralService';
import PageHeader from '../components/common/PageHeader';

const REFERRAL_GOAL = 2;

const Referral: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, userProfile } = useAuth();
  const navigate = useNavigate();
  const isDarkMode = theme.palette.mode === 'dark';

  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralCount, setReferralCount] = useState(0);
  const [referralStats, setReferralStats] = useState<ReferralStats>({ total: 0, rewards: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const isLifetime = hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium);

  const referralUrl = referralCode ? `https://kivity.app/register?ref=${referralCode}` : '';

  useEffect(() => {
    if (!user?.uid) return;

    setLoading(true);
    Promise.all([
      ensureReferralCode(user.uid),
      countMyReferrals(user.uid),
      getUserReferrals(user.uid),
    ])
      .then(([code, count, stats]) => {
        setReferralCode(code);
        setReferralCount(count);
        setReferralStats(stats);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to load referral data');
      })
      .finally(() => setLoading(false));
  }, [user?.uid]);

  const handleCopyLink = useCallback(() => {
    if (!referralUrl) return;
    navigator.clipboard.writeText(referralUrl).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }).catch(() => {});
  }, [referralUrl]);

  const handleCopyCode = useCallback(() => {
    if (!referralCode) return;
    navigator.clipboard.writeText(referralCode).then(() => {
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    }).catch(() => {});
  }, [referralCode]);

  const handleShare = useCallback(async () => {
    if (!referralUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join me on Kivity',
          text: 'I use Kivity to manage my family schedule. Join me — it\'s free!',
          url: referralUrl,
        });
      } catch {
        // User cancelled or share failed — fall back to copy
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  }, [referralUrl, handleCopyLink]);

  const handleDownloadQR = useCallback(() => {
    const svg = document.getElementById('kivity-referral-qr');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0);
      const link = document.createElement('a');
      link.download = `kivity-referral-${referralCode}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  }, [referralCode]);

  const formatReward = (code: string): string => {
    if (code === 'REFERRAL_1MONTH') return '1 month Premium earned';
    if (code.startsWith('EXT:')) return `Membership extended to ${code.slice(4)}`;
    return code;
  };

  const progressValue = Math.min((referralCount / REFERRAL_GOAL) * 100, 100);
  const rewardEarned = referralStats.rewards.length > 0;

  if (loading) {
    return (
      <Box sx={{ maxWidth: '800px', mx: 'auto', px: { xs: 2, sm: 3 }, py: 2 }}>
        <PageHeader title="Refer a Friend" icon={<CardGiftcardIcon />} />
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: '800px', mx: 'auto', px: { xs: 2, sm: 3 }, py: 2 }}>
      <PageHeader
        title="Refer a Friend"
        icon={<CardGiftcardIcon />}
        subtitle="Invite friends to Kivity and earn 1 month of Premium when 2 friends join"
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Lifetime user note */}
      {isLifetime && (
        <Alert severity="info" sx={{ mb: 3 }}>
          You have lifetime Family+ access — referral rewards don't apply to your plan, but you can still share Kivity with friends!
        </Alert>
      )}

      {/* Progress card */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3 },
          mb: 3,
          borderRadius: 3,
          border: `1px solid ${alpha(theme.palette.primary.main, 0.3)}`,
          background: isDarkMode
            ? alpha(theme.palette.primary.main, 0.06)
            : alpha(theme.palette.primary.main, 0.04),
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              {rewardEarned ? 'Reward earned!' : 'Your progress'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {rewardEarned
                ? 'You earned 1 month of Premium. Keep sharing to earn more!'
                : referralCount >= REFERRAL_GOAL
                  ? 'Threshold reached — reward is being processed'
                  : `${REFERRAL_GOAL - Math.min(referralCount, REFERRAL_GOAL)} more friend${REFERRAL_GOAL - referralCount === 1 ? '' : 's'} to earn 1 month free`}
            </Typography>
          </Box>
          <Chip
            label={`${Math.min(referralCount, REFERRAL_GOAL)}/${REFERRAL_GOAL}`}
            color={referralCount >= REFERRAL_GOAL ? 'success' : 'primary'}
            sx={{ fontWeight: 700, fontSize: '1rem', height: 36 }}
            icon={rewardEarned ? <AutoAwesomeIcon /> : undefined}
          />
        </Box>
        <LinearProgress
          variant="determinate"
          value={progressValue}
          color={referralCount >= REFERRAL_GOAL ? 'success' : 'primary'}
          sx={{ height: 8, borderRadius: 4 }}
        />
      </Paper>

      {/* Referral link */}
      <Paper elevation={1} sx={{ p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3 }}>
        <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1.5 }}>
          Your referral link
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5 }}>
          <TextField
            value={referralUrl}
            size="small"
            fullWidth
            InputProps={{ readOnly: true }}
            sx={{ flexGrow: 1, fontFamily: 'monospace' }}
          />
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
            <Button
              variant={linkCopied ? 'outlined' : 'contained'}
              color={linkCopied ? 'success' : 'primary'}
              startIcon={linkCopied ? <CheckCircleOutlineIcon /> : <ContentCopyIcon />}
              onClick={handleCopyLink}
              sx={{ whiteSpace: 'nowrap' }}
              size={isMobile ? 'small' : 'medium'}
            >
              {linkCopied ? 'Copied!' : 'Copy'}
            </Button>
            <Button
              variant="outlined"
              startIcon={<ShareIcon />}
              onClick={handleShare}
              size={isMobile ? 'small' : 'medium'}
            >
              Share
            </Button>
          </Stack>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 2, flexWrap: 'wrap' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2" color="text.secondary">Your code:</Typography>
            <Chip
              label={referralCode ?? '—'}
              size="small"
              variant="outlined"
              sx={{ fontFamily: 'monospace', fontWeight: 700, letterSpacing: 1 }}
              onClick={handleCopyCode}
            />
            {codeCopied && (
              <Typography variant="caption" color="success.main">Copied!</Typography>
            )}
          </Box>
          <Button
            size="small"
            startIcon={<QrCodeIcon />}
            onClick={() => setQrOpen(true)}
            variant="outlined"
          >
            QR Code
          </Button>
        </Box>
      </Paper>

      {/* How it works */}
      <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3, bgcolor: isDarkMode ? 'grey.900' : 'grey.50' }}>
        <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
          How it works
        </Typography>
        <Stack spacing={1.5}>
          {[
            { step: '1', text: 'Share your link or code with friends and family' },
            { step: '2', text: 'They sign up for a free Kivity account using your link' },
            { step: '3', text: 'When 2 friends join, you earn 1 month of Premium automatically' },
          ].map(({ step, text }) => (
            <Box key={step} sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
              <Chip label={step} size="small" color="primary" sx={{ fontWeight: 700, flexShrink: 0, mt: 0.25 }} />
              <Typography variant="body2" color="text.secondary">{text}</Typography>
            </Box>
          ))}
        </Stack>
      </Paper>

      {/* Reward history */}
      {referralStats.rewards.length > 0 && (
        <Paper elevation={1} sx={{ p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3 }}>
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 1.5 }}>
            Rewards earned
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {referralStats.rewards.map((code) => (
              <Chip
                key={code}
                label={formatReward(code)}
                color="success"
                variant="outlined"
                icon={<AutoAwesomeIcon />}
              />
            ))}
          </Stack>
        </Paper>
      )}

      {/* QR Code Dialog */}
      <Dialog open={qrOpen} onClose={() => setQrOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          Your QR Code
          <IconButton size="small" onClick={() => setQrOpen(false)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', pb: 1 }}>
          <Box sx={{ display: 'inline-block', p: 2, bgcolor: '#fff', borderRadius: 2 }}>
            {referralUrl && (
              <QRCodeSVG
                id="kivity-referral-qr"
                value={referralUrl}
                size={220}
                imageSettings={{
                  src: '/logo.png',
                  width: 48,
                  height: 48,
                  excavate: true,
                }}
              />
            )}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            Scan to join Kivity with your referral code
          </Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
          <Button variant="outlined" onClick={handleDownloadQR}>
            Download PNG
          </Button>
          <Button variant="contained" onClick={() => setQrOpen(false)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Referral;
