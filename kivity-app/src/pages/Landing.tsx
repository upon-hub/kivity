import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Avatar,
  useTheme,
  alpha,
  Stack,
  Chip,
  Paper,
  Fade,
  Slide,
  AvatarGroup,
} from '@mui/material';
import {
  Security as SecurityIcon,
  CheckCircle as CheckCircleIcon,
  ArrowForward as ArrowForwardIcon,
  Star as StarIcon,
  CalendarToday as CalendarTodayIcon,
  SyncAlt as SyncAltIcon,
  WarningAmber as WarningAmberIcon,
  LibraryBooks as LibraryBooksIcon,
  PictureAsPdf as PictureAsPdfIcon,
  ChildCare as ChildCareIcon,
  VerifiedUser as VerifiedUserIcon,
  VisibilityOff as VisibilityOffIcon,
  Event as EventIcon,
  Send as SendIcon,
  HowToReg as HowToRegIcon,
  Devices as DevicesIcon,
  CreditCardOff as CreditCardOffIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../components/Logo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import Footer from '../components/Footer';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const { t, language } = useLanguage();

  const [heroVisible, setHeroVisible] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Supabase sends OAuth server-side errors to the Site URL (landing page) instead of
  // /auth/callback. Detect error params in query string or hash and forward to /login.
  useEffect(() => {
    const errCode = searchParams.get('error');
    const errDesc = searchParams.get('error_description');
    if (errCode || errDesc) {
      const params = new URLSearchParams();
      if (errCode) params.set('error', errCode);
      if (errDesc) params.set('error_description', errDesc);
      navigate(`/login?${params.toString()}`, { replace: true });
      return;
    }
    // Also check hash fragment (Supabase implicit-flow fallback)
    const hash = window.location.hash.slice(1);
    if (hash) {
      const hashParams = new URLSearchParams(hash);
      const hashErr = hashParams.get('error');
      const hashErrDesc = hashParams.get('error_description');
      if (hashErr || hashErrDesc) {
        const params = new URLSearchParams();
        if (hashErr) params.set('error', hashErr);
        if (hashErrDesc) params.set('error_description', hashErrDesc);
        navigate(`/login?${params.toString()}`, { replace: true });
        return;
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    setHeroVisible(true);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleGetStarted = () => navigate('/register');

  const steps = [
    {
      num: '1',
      icon: <ChildCareIcon sx={{ fontSize: 32 }} />,
      title: language === 'zh' ? '添加孩子' : 'Add Your Children',
      desc: language === 'zh'
        ? '为每个孩子创建彩色编码的档案，以便快速识别。'
        : 'Create colour-coded profiles for each child for instant visual recognition.',
      color: '#3B82F6',
    },
    {
      num: '2',
      icon: <CalendarTodayIcon sx={{ fontSize: 32 }} />,
      title: language === 'zh' ? '安排活动' : 'Schedule Activities',
      desc: language === 'zh'
        ? '添加一次性或重复活动，并自动检测时间冲突。'
        : 'Add one-time or recurring activities with automatic conflict detection built in.',
      color: '#10B981',
    },
    {
      num: '3',
      icon: <SyncAltIcon sx={{ fontSize: 32 }} />,
      title: language === 'zh' ? '与共同家长同步' : 'Sync with Co-Parent',
      desc: language === 'zh'
        ? '邀请共同家长，两个家庭实时共享日程——无需额外沟通。'
        : 'Invite your co-parent and both households share the schedule in real time — no extra communication needed.',
      color: '#8B5CF6',
    },
  ];

  const features = [
    {
      icon: <CalendarTodayIcon sx={{ fontSize: 40 }} />,
      title: language === 'zh' ? '智能日历' : 'Smart Calendar',
      desc: language === 'zh'
        ? '月、周、日多视图，支持拖放重新排程，移动端友好。'
        : 'Month, week, and day views with drag-and-drop rescheduling and mobile-optimised touch support.',
      color: '#3B82F6',
    },
    {
      icon: <SyncAltIcon sx={{ fontSize: 40 }} />,
      title: language === 'zh' ? '共同家长同步' : 'Co-Parent Sync',
      desc: language === 'zh'
        ? '两个家庭实时同步日程，无需群聊或手动同步。'
        : 'Real-time schedule sync across two households. No group chats, no manual updates, no missed handoffs.',
      color: '#10B981',
    },
    {
      icon: <WarningAmberIcon sx={{ fontSize: 40 }} />,
      title: language === 'zh' ? '冲突检测' : 'Conflict Detection',
      desc: language === 'zh'
        ? '自动检测时间重叠，在安排前提醒您潜在冲突。'
        : 'Automatic overlap detection flags scheduling conflicts before they happen — not after.',
      color: '#F59E0B',
    },
    {
      icon: <LibraryBooksIcon sx={{ fontSize: 40 }} />,
      title: language === 'zh' ? '活动模板' : 'Activity Templates',
      desc: language === 'zh'
        ? '预建常见活动模板（足球练习、钢琴课、游泳），快速添加。'
        : 'Pre-built templates for common activities — soccer practice, piano lessons, swimming — added in seconds.',
      color: '#8B5CF6',
    },
    {
      icon: <PictureAsPdfIcon sx={{ fontSize: 40 }} />,
      title: language === 'zh' ? 'PDF 导出' : 'PDF Export',
      desc: language === 'zh'
        ? '导出专业家庭日程表，打印或通过邮件分享。'
        : 'Export professional family schedule PDFs — print them, email them, or share with caregivers.',
      color: '#14B8A6',
    },
    {
      icon: <SecurityIcon sx={{ fontSize: 40 }} />,
      title: language === 'zh' ? '隐私优先' : 'Privacy First',
      desc: language === 'zh'
        ? '行级安全策略保护您的数据，不投放广告，不出售数据。'
        : 'Supabase Row Level Security on every table. No ads. No data selling. Your family data stays yours.',
      color: '#EF4444',
    },
  ];

  const stats = [
    {
      number: language === 'zh' ? '无订阅费' : 'No subscription fees',
      label: language === 'zh' ? '一次性付款，永久使用。' : 'One-time payment. Yours forever.',
    },
    {
      number: language === 'zh' ? '实时同步' : 'Real-time sync',
      label: language === 'zh' ? '两个家庭，始终同步。' : 'Both households, always in sync.',
    },
    {
      number: language === 'zh' ? '任意设备可用' : 'Works on any device',
      label: language === 'zh' ? '网页、iOS、Android。随时随地。' : 'Web, iOS, Android. Always with you.',
    },
  ];

  const coParentSteps = [
    {
      num: '1',
      icon: <SendIcon sx={{ fontSize: 32 }} />,
      title: language === 'zh' ? '发送邀请' : 'Send an invite',
      desc: language === 'zh'
        ? '输入共同家长的电子邮件，他们立即收到邀请链接。'
        : "Enter your co-parent's email. They get an invitation link instantly.",
      color: '#3B82F6',
    },
    {
      num: '2',
      icon: <HowToRegIcon sx={{ fontSize: 32 }} />,
      title: language === 'zh' ? '他们接受邀请' : 'They accept',
      desc: language === 'zh'
        ? '共同家长点击链接，创建免费账户，加入您的共享空间。'
        : 'Your co-parent clicks the link, creates a free account, and joins your shared space.',
      color: '#10B981',
    },
    {
      num: '3',
      icon: <SyncAltIcon sx={{ fontSize: 32 }} />,
      title: language === 'zh' ? '共同查看日程' : 'See schedules together',
      desc: language === 'zh'
        ? '两个家庭实时查看同一个日历，不再来回发短信。'
        : 'Both households see the same calendar in real time. No more back-and-forth texts.',
      color: '#8B5CF6',
    },
  ];

  const trustSignals = [
    {
      icon: <SecurityIcon sx={{ fontSize: 36 }} />,
      title: language === 'zh' ? '您的数据属于您' : 'Your Data Stays Yours',
      desc: language === 'zh'
        ? '所有表使用 Supabase 行级安全策略。我们不出售您的数据，不投放广告。'
        : 'Every table uses Supabase Row Level Security. We do not sell your data or serve ads.',
      color: '#3B82F6',
    },
    {
      icon: <VisibilityOffIcon sx={{ fontSize: 36 }} />,
      title: language === 'zh' ? '零社交追踪' : 'Zero Social Tracking',
      desc: language === 'zh'
        ? '完全私密。没有社交动态，没有公开档案，没有追踪。这是一个私密的家庭工具，不是社交网络。'
        : 'Completely private. No social feed. No public profiles. No tracking. This is a private family tool, not a social network.',
      color: '#10B981',
    },
    {
      icon: <VerifiedUserIcon sx={{ fontSize: 36 }} />,
      title: language === 'zh' ? '您的权利受到保护' : 'Your Rights Protected',
      desc: language === 'zh'
        ? '随时导出或删除您的全部数据。您的权利，我们尊重——无阻碍，无暗模式。'
        : 'Export or delete all your data at any time. Your rights, respected — no friction, no dark patterns.',
      color: '#8B5CF6',
    },
  ];

  const freeFeatures = [
    language === 'zh' ? '最多2个孩子档案' : 'Up to 2 child profiles',
    language === 'zh' ? '完整日历（月/周/日）' : 'Full calendar — month, week, day',
    language === 'zh' ? '一次性和重复活动' : 'One-time and recurring activities',
    language === 'zh' ? '冲突检测' : 'Conflict detection',
    language === 'zh' ? 'PDF 导出' : 'PDF schedule export',
    language === 'zh' ? '移动 PWA' : 'Mobile PWA',
    language === 'zh' ? '深色/浅色主题' : 'Dark / light theme',
  ];

  const premiumFeatures = [
    language === 'zh' ? '免费版所有功能' : 'Everything in Free',
    language === 'zh' ? '无限孩子档案' : 'Unlimited child profiles',
    language === 'zh' ? '共同家长邀请与同步' : 'Co-parent invite and real-time sync',
    language === 'zh' ? '跨家庭共享活动' : 'Shared activities across households',
    language === 'zh' ? '跨家庭日历视图' : 'Cross-household calendar view',
    language === 'zh' ? '优先支持' : 'Priority support',
    language === 'zh' ? '终身访问，无订阅' : 'Lifetime access — no recurring fees',
  ];

  return (
    // Root has NO overflow property — required for position:fixed nav to stick on mobile/Safari
    <Box sx={{
      minHeight: '100vh',
      maxWidth: '100vw',
      bgcolor: isDarkMode ? '#0f172a' : '#f8fafc',
    }}>
      {/* ─── Navigation ─── */}
      <Box sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        transition: 'all 0.3s ease',
        py: scrolled ? 1.5 : 3,
        bgcolor: scrolled ? (isDarkMode ? alpha('#0f172a', 0.6) : alpha('#ffffff', 0.6)) : 'transparent',
        backdropFilter: scrolled ? 'blur(20px)' : 'none',
        borderBottom: scrolled ? `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}` : 'none',
        boxShadow: scrolled ? '0 8px 32px 0 rgba(0,0,0,0.1)' : 'none',
      }}>
        <Container maxWidth="xl">
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Logo variant="large" showText />
            <Stack direction="row" spacing={{ xs: 1, sm: 2 }} alignItems="center">
              <Button
                component={RouterLink}
                to="/login"
                variant="outlined"
                size="small"
                sx={{
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: { xs: '0.85rem', sm: '0.875rem' },
                  px: { xs: 1.5, sm: 2 },
                  borderRadius: '8px',
                  borderColor: isDarkMode ? alpha('#ffffff', 0.35) : alpha('#000000', 0.2),
                  color: isDarkMode ? 'white' : 'text.primary',
                  '&:hover': {
                    borderColor: isDarkMode ? alpha('#ffffff', 0.6) : alpha('#000000', 0.4),
                    background: isDarkMode ? alpha('#ffffff', 0.06) : alpha('#000000', 0.04),
                  },
                }}
              >
                {t('landing.header.login')}
              </Button>
              <Button
                component={RouterLink}
                to="/register"
                variant="contained"
                size="small"
                sx={{
                  fontWeight: 700,
                  textTransform: 'none',
                  fontSize: { xs: '0.85rem', sm: '0.875rem' },
                  px: { xs: 1.5, sm: 2 },
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #3B82F6 0%, #10B981 100%)',
                  boxShadow: 'none',
                }}
              >
                {language === 'zh' ? '注册' : 'Sign Up'}
              </Button>
              <LanguageSwitcher />
            </Stack>
          </Stack>
        </Container>
      </Box>

      {/* Content wrapper — overflowX:hidden lives here, not on the root, so fixed nav is unaffected */}
      <Box sx={{ overflowX: 'hidden', position: 'relative' }}>
      {/* Background Decorators */}
      <Box sx={{
        position: 'absolute',
        top: -100,
        right: -100,
        width: 600,
        height: 600,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(59,130,246,0.1) 0%, rgba(16,185,129,0.05) 50%, transparent 100%)',
        filter: 'blur(60px)',
        zIndex: 0,
        animation: 'float 20s infinite ease-in-out',
      }} />
      <Box sx={{
        position: 'absolute',
        top: '40%',
        left: -200,
        width: 500,
        height: 500,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, rgba(139,92,246,0.05) 50%, transparent 100%)',
        filter: 'blur(80px)',
        zIndex: 0,
      }} />

      {/* ─── Hero ─── */}
      <Container maxWidth="xl" sx={{ pt: { xs: 16, md: 24 }, pb: 12, position: 'relative', zIndex: 1 }}>
        <Grid container spacing={8} alignItems="center">
          <Grid item xs={12} md={6}>
            <Fade in={heroVisible} timeout={800}>
              <Box>
                <Chip
                  label={language === 'zh' ? '✨ 专为共同育儿设计' : '✨ Built for Co-Parenting'}
                  sx={{
                    mb: 3,
                    bgcolor: alpha('#3B82F6', 0.1),
                    color: '#3B82F6',
                    fontWeight: 700,
                    borderRadius: '8px',
                    px: 1,
                  }}
                />

                <Typography variant="h1" sx={{
                  fontSize: { xs: '2.5rem', md: '4rem' },
                  fontWeight: 800,
                  lineHeight: { xs: 1.2, md: 1.1 },
                  mb: 3,
                  background: isDarkMode
                    ? 'linear-gradient(to right, #fff 0%, #cbd5e1 100%)'
                    : 'linear-gradient(to right, #0f172a 0%, #334155 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}>
                  {language === 'zh' ? '家庭日程，' : 'Family Scheduling,'} <br />
                  <Box component="span" sx={{
                    background: 'linear-gradient(135deg, #3B82F6 0%, #10B981 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}>
                    {language === 'zh' ? '终于井然有序' : 'Finally Organised'}
                  </Box>
                </Typography>

                <Typography variant="h5" sx={{
                  color: 'text.secondary',
                  mb: 5,
                  lineHeight: 1.6,
                  maxWidth: '500px',
                  fontSize: { xs: '1.1rem', md: '1.25rem' },
                }}>
                  {language === 'zh'
                    ? 'Kivity 帮助共同家长管理孩子的活动、实时同步日程，并自动检测日程冲突——两个家庭，一个平台。'
                    : 'Kivity helps co-parents manage children\'s activities, sync schedules in real time, and catch conflicts automatically — two households, one organised platform.'}
                </Typography>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Button
                    onClick={handleGetStarted}
                    variant="contained"
                    size="large"
                    endIcon={<ArrowForwardIcon />}
                    sx={{
                      fontSize: '1.1rem',
                      fontWeight: 700,
                      px: 4,
                      py: 1.5,
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #3B82F6 0%, #10B981 100%)',
                      boxShadow: '0 10px 25px -5px rgba(59, 130, 246, 0.4)',
                      transition: 'all 0.3s',
                      textTransform: 'none',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: '0 20px 30px -10px rgba(16, 185, 129, 0.5)',
                      },
                    }}
                  >
                    {language === 'zh' ? '免费开始' : 'Get Started Free'}
                  </Button>

                  <Button
                    component="a"
                    href="#how-it-works"
                    variant="outlined"
                    size="large"
                    sx={{
                      fontSize: '1.1rem',
                      fontWeight: 700,
                      px: 4,
                      py: 1.5,
                      borderRadius: '12px',
                      textTransform: 'none',
                      borderColor: isDarkMode ? alpha('#fff', 0.2) : 'divider',
                      color: 'text.primary',
                      backdropFilter: 'blur(10px)',
                      background: isDarkMode ? alpha('#ffffff', 0.05) : 'transparent',
                      '&:hover': {
                        borderColor: isDarkMode ? alpha('#fff', 0.4) : 'text.primary',
                        background: isDarkMode ? alpha('#ffffff', 0.1) : alpha('#000', 0.05),
                      },
                    }}
                  >
                    {language === 'zh' ? '了解工作原理' : 'See How It Works'}
                  </Button>
                </Stack>

                {/* Social Proof Mini */}
                <Stack direction="row" alignItems="center" spacing={2} sx={{ mt: 6 }}>
                  <Stack direction="row" spacing={-1}>
                    {['J', 'D', 'A', 'M'].map((letter, i) => (
                      <Avatar
                        key={i}
                        sx={{
                          width: 32,
                          height: 32,
                          border: '2px solid white',
                          bgcolor: ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B'][i],
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}
                      >
                        {letter}
                      </Avatar>
                    ))}
                  </Stack>
                  <Box>
                    <Stack direction="row" spacing={0.5}>
                      {[1, 2, 3, 4, 5].map(i => <StarIcon key={i} sx={{ color: '#F59E0B', fontSize: 16 }} />)}
                    </Stack>
                    <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                      {language === 'zh' ? '家长们信任的共同育儿平台' : 'Trusted by co-parents to keep families organised'}
                    </Typography>
                  </Box>
                </Stack>
              </Box>
            </Fade>
          </Grid>

          {/* Hero Mockup */}
          <Grid item xs={12} md={6}>
            <Slide direction="left" in={heroVisible} timeout={1000}>
              <Box sx={{ position: 'relative', perspective: '1000px' }}>
                {/* Floating card — co-parent sync */}
                <Box sx={{
                  position: 'absolute',
                  top: -40,
                  right: 40,
                  zIndex: 2,
                  animation: 'float 6s infinite ease-in-out',
                  animationDelay: '1s',
                }}>
                  <Paper elevation={4} sx={{ p: 2, borderRadius: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: '#10B981' }}><SyncAltIcon fontSize="small" /></Avatar>
                    <Box>
                      <Typography variant="subtitle2" fontWeight="bold">
                        {language === 'zh' ? '共同家长已同步' : 'Co-parent synced'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {language === 'zh' ? '刚刚更新' : 'Updated just now'}
                      </Typography>
                    </Box>
                  </Paper>
                </Box>

                {/* Floating card — conflict detected */}
                <Box sx={{
                  position: 'absolute',
                  bottom: 70,
                  left: -20,
                  zIndex: 2,
                  animation: 'float 7s infinite ease-in-out',
                }}>
                  <Paper elevation={4} sx={{ p: 2, borderRadius: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: '#F59E0B' }}><WarningAmberIcon fontSize="small" /></Avatar>
                    <Box>
                      <Typography variant="subtitle2" fontWeight="bold">
                        {language === 'zh' ? '检测到时间冲突' : 'Conflict detected'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {language === 'zh' ? '周五下午 4:00' : 'Friday, 4:00 PM'}
                      </Typography>
                    </Box>
                  </Paper>
                </Box>

                {/* Main Dashboard Mockup */}
                <Paper
                  sx={{
                    width: '100%',
                    aspectRatio: '4/3',
                    borderRadius: '24px',
                    p: 3,
                    background: isDarkMode
                      ? 'linear-gradient(135deg, rgba(30,41,59,0.9) 0%, rgba(15,23,42,0.95) 100%)'
                      : 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
                    border: `1px solid ${isDarkMode ? alpha('#ffffff', 0.1) : alpha('#000', 0.05)}`,
                    boxShadow: '0 50px 100px -20px rgba(50,50,93,0.15), 0 30px 60px -30px rgba(0,0,0,0.1)',
                    transform: 'rotateY(-10deg) rotateX(5deg)',
                    transition: 'transform 0.5s',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                    '&:hover': { transform: 'rotateY(0deg) rotateX(0deg)' },
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="h6" fontWeight="bold">
                      {language === 'zh' ? '本周家庭日程' : "This Week's Schedule"}
                    </Typography>
                    <AvatarGroup max={3} sx={{ '& .MuiAvatar-root': { width: 32, height: 32, fontSize: '0.8rem' } }}>
                      <Avatar sx={{ bgcolor: '#3B82F6' }}>O</Avatar>
                      <Avatar sx={{ bgcolor: '#10B981' }}>E</Avatar>
                      <Avatar sx={{ bgcolor: '#F59E0B' }}>L</Avatar>
                    </AvatarGroup>
                  </Box>

                  {[
                    {
                      title: language === 'zh' ? 'Oliver 钢琴课' : "Oliver's Piano Lesson",
                      time: '3:30 PM',
                      color: '#3B82F6',
                      sub: language === 'zh' ? '已与共同家长同步 ✓' : 'Co-parent synced ✓',
                    },
                    {
                      title: language === 'zh' ? 'Emma 体操训练' : "Emma's Gymnastics",
                      time: '5:00 PM',
                      color: '#F59E0B',
                      sub: language === 'zh' ? '⚠ 检测到时间冲突' : '⚠ Conflict detected',
                    },
                    {
                      title: language === 'zh' ? 'Liam 足球练习' : "Liam's Soccer Practice",
                      time: language === 'zh' ? '明天' : 'Tomorrow',
                      color: '#10B981',
                      sub: language === 'zh' ? '每周重复' : 'Recurring weekly',
                    },
                  ].map((act, i) => (
                    <Box key={i} sx={{
                      p: 2,
                      borderRadius: 3,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      bgcolor: isDarkMode ? alpha(act.color, 0.1) : alpha(act.color, 0.05),
                      borderLeft: `4px solid ${act.color}`,
                    }}>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" fontWeight="bold">{act.title}</Typography>
                        <Stack direction="row" spacing={1} alignItems="center" mt={0.5}>
                          <Chip size="small" label={act.time} sx={{ height: 20, fontSize: '0.65rem' }} />
                          <Typography variant="caption" color="text.secondary">{act.sub}</Typography>
                        </Stack>
                      </Box>
                    </Box>
                  ))}
                </Paper>
              </Box>
            </Slide>
          </Grid>
        </Grid>
      </Container>

      {/* ─── How It Works ─── */}
      <Box id="how-it-works" sx={{ py: 12, bgcolor: isDarkMode ? '#1e293b' : 'white' }}>
        <Container maxWidth="lg">
          <Box textAlign="center" mb={8}>
            <Typography variant="overline" color="primary" fontWeight={700} letterSpacing={1.2}>
              {language === 'zh' ? '使用方法' : 'HOW IT WORKS'}
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 800, mt: 1, fontSize: { xs: '2rem', md: '2.75rem' } }}>
              {language === 'zh' ? '三步开始使用' : 'Set up in three steps'}
            </Typography>
          </Box>

          <Grid container spacing={4} justifyContent="center">
            {steps.map((step, idx) => (
              <Grid item xs={12} md={4} key={idx}>
                <Box sx={{ textAlign: 'center', px: 2 }}>
                  <Box sx={{
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    bgcolor: alpha(step.color, 0.12),
                    color: step.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 3,
                    position: 'relative',
                  }}>
                    {step.icon}
                    <Box sx={{
                      position: 'absolute',
                      top: -6,
                      right: -6,
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      bgcolor: step.color,
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                    }}>
                      {step.num}
                    </Box>
                  </Box>
                  <Typography variant="h5" fontWeight={700} gutterBottom>
                    {step.title}
                  </Typography>
                  <Typography color="text.secondary" sx={{ lineHeight: 1.7 }}>
                    {step.desc}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* ─── Features Grid ─── */}
      <Box sx={{ py: 12, bgcolor: isDarkMode ? '#0f172a' : '#f8fafc' }}>
        <Container maxWidth="lg">
          <Box textAlign="center" mb={10}>
            <Typography variant="overline" color="primary" fontWeight={700} letterSpacing={1.2}>
              {language === 'zh' ? '功能概览' : 'FEATURES'}
            </Typography>
            <Typography variant="h2" sx={{
              fontWeight: 800,
              mt: 1,
              mb: 3,
              fontSize: { xs: '2rem', md: '2.75rem' },
            }}>
              {language === 'zh' ? '家庭所需的一切功能' : 'Everything your family needs'}
            </Typography>
            <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto', fontWeight: 400 }}>
              {language === 'zh'
                ? '专为共同家长设计——不只是又一个家庭日历应用。'
                : 'Designed specifically for co-parenting — not just another family calendar app.'}
            </Typography>
          </Box>

          <Grid container spacing={4}>
            {features.map((feature, idx) => (
              <Grid item xs={12} sm={6} md={4} key={idx}>
                <Card
                  elevation={0}
                  sx={{
                    height: '100%',
                    p: 2,
                    borderRadius: 6,
                    background: isDarkMode ? alpha('#ffffff', 0.03) : alpha(feature.color, 0.05),
                    backdropFilter: 'blur(16px)',
                    border: `1px solid ${isDarkMode ? alpha('#ffffff', 0.1) : 'transparent'}`,
                    transition: 'all 0.3s',
                    boxShadow: isDarkMode ? '0 8px 32px 0 rgba(0,0,0,0.2)' : 'none',
                    '&:hover': {
                      borderColor: feature.color,
                      transform: 'translateY(-8px)',
                      boxShadow: `0 20px 40px -15px ${alpha(feature.color, 0.4)}`,
                      background: isDarkMode ? alpha('#ffffff', 0.05) : alpha(feature.color, 0.08),
                    },
                  }}
                >
                  <Box sx={{ p: 4, pb: 0, textAlign: 'center' }}>
                    <Avatar sx={{
                      width: 72,
                      height: 72,
                      bgcolor: isDarkMode ? alpha(feature.color, 0.2) : alpha(feature.color, 0.1),
                      color: feature.color,
                      mx: 'auto',
                      boxShadow: `0 10px 20px -5px ${alpha(feature.color, 0.3)}`,
                    }}>
                      {feature.icon}
                    </Avatar>
                  </Box>
                  <CardContent sx={{ textAlign: 'center', p: 4, pt: 3 }}>
                    <Typography variant="h5" fontWeight={700} gutterBottom>
                      {feature.title}
                    </Typography>
                    <Typography color="text.secondary" sx={{ lineHeight: 1.6 }}>
                      {feature.desc}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Stats Bar */}
          <Paper
            elevation={24}
            sx={{
              mt: 10,
              p: 6,
              borderRadius: 6,
              background: 'linear-gradient(135deg, rgba(15,23,42,0.9) 0%, rgba(30,41,59,0.95) 100%)',
              backdropFilter: 'blur(20px)',
              border: `1px solid ${alpha('#ffffff', 0.1)}`,
              color: 'white',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            }}
          >
            <Box sx={{
              position: 'absolute',
              top: 0,
              right: 0,
              width: '100%',
              height: '100%',
              backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(59,130,246,0.2) 0%, transparent 50%)',
            }} />
            <Grid container spacing={4} justifyContent="center" sx={{ position: 'relative', zIndex: 1 }}>
              {stats.map((stat, i) => (
                <Grid item xs={12} md={4} key={i}>
                  <Box textAlign="center">
                    <Typography variant="h4" fontWeight={800} sx={{ color: '#3B82F6', mb: 1 }}>
                      {stat.number}
                    </Typography>
                    <Typography variant="h6" sx={{ color: alpha('#fff', 0.7) }}>
                      {stat.label}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Container>
      </Box>

      {/* ─── Pricing ─── */}
      <Box sx={{ py: 12, bgcolor: isDarkMode ? '#1e293b' : 'white' }}>
        <Container maxWidth="md">
          <Box textAlign="center" mb={8}>
            <Typography variant="overline" color="primary" fontWeight={700} letterSpacing={1.2}>
              {language === 'zh' ? '价格' : 'PRICING'}
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 800, mt: 1, fontSize: { xs: '2rem', md: '2.75rem' } }}>
              {language === 'zh' ? '简单、透明的价格' : 'Simple, transparent pricing'}
            </Typography>
            <Typography variant="h6" color="text.secondary" sx={{ mt: 2, fontWeight: 400 }}>
              {language === 'zh'
                ? '一次性付款。不是订阅。永久使用。'
                : 'One-time payment. Not a subscription. Yours forever.'}
            </Typography>
          </Box>

          <Grid container spacing={4} justifyContent="center">
            {/* Free Tier */}
            <Grid item xs={12} sm={6}>
              <Paper
                elevation={0}
                sx={{
                  p: 4,
                  borderRadius: 6,
                  height: '100%',
                  border: `1px solid ${isDarkMode ? alpha('#ffffff', 0.12) : alpha('#000', 0.08)}`,
                  background: isDarkMode ? alpha('#ffffff', 0.03) : '#ffffff',
                }}
              >
                <Typography variant="h5" fontWeight={800} gutterBottom>
                  {language === 'zh' ? '免费版' : 'Free'}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
                  <Typography variant="h3" fontWeight={800}>$0</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {language === 'zh' ? '永久免费，无需信用卡' : 'Free forever, no credit card needed'}
                </Typography>
                <Stack spacing={1.5} sx={{ mb: 4 }}>
                  {freeFeatures.map((f, i) => (
                    <Stack key={i} direction="row" spacing={1} alignItems="center">
                      <CheckCircleIcon sx={{ fontSize: 18, color: '#10B981' }} />
                      <Typography variant="body2">{f}</Typography>
                    </Stack>
                  ))}
                </Stack>
                <Button
                  component={RouterLink}
                  to="/register"
                  variant="outlined"
                  fullWidth
                  sx={{ borderRadius: '12px', fontWeight: 700, py: 1.5, textTransform: 'none' }}
                >
                  {language === 'zh' ? '免费开始' : 'Get Started Free'}
                </Button>
              </Paper>
            </Grid>

            {/* Premium Tier */}
            <Grid item xs={12} sm={6}>
              <Paper
                elevation={0}
                sx={{
                  p: 4,
                  borderRadius: 6,
                  height: '100%',
                  border: `2px solid #3B82F6`,
                  background: isDarkMode
                    ? 'linear-gradient(135deg, rgba(59,130,246,0.08) 0%, rgba(16,185,129,0.05) 100%)'
                    : 'linear-gradient(135deg, rgba(59,130,246,0.04) 0%, rgba(16,185,129,0.03) 100%)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <Chip
                  label={language === 'zh' ? '推荐' : 'Recommended'}
                  size="small"
                  sx={{
                    position: 'absolute',
                    top: 20,
                    right: 20,
                    bgcolor: '#3B82F6',
                    color: 'white',
                    fontWeight: 700,
                  }}
                />
                <Typography variant="h5" fontWeight={800} gutterBottom>
                  {language === 'zh' ? '高级版' : 'Premium'}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
                  <Typography variant="h3" fontWeight={800} sx={{ color: '#3B82F6' }}>$4.99</Typography>
                  <Typography variant="body1" color="text.secondary">NZD</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {language === 'zh' ? '一次性付款 · 终身使用 · 无订阅费' : 'One-time payment · Lifetime access · No subscriptions'}
                </Typography>
                <Stack spacing={1.5} sx={{ mb: 4 }}>
                  {premiumFeatures.map((f, i) => (
                    <Stack key={i} direction="row" spacing={1} alignItems="center">
                      <CheckCircleIcon sx={{ fontSize: 18, color: '#3B82F6' }} />
                      <Typography variant="body2" fontWeight={i === 0 ? 700 : 400}>{f}</Typography>
                    </Stack>
                  ))}
                </Stack>
                <Button
                  component={RouterLink}
                  to="/register"
                  variant="contained"
                  fullWidth
                  sx={{
                    borderRadius: '12px',
                    fontWeight: 700,
                    py: 1.5,
                    textTransform: 'none',
                    background: 'linear-gradient(135deg, #3B82F6 0%, #10B981 100%)',
                    boxShadow: '0 10px 25px -5px rgba(59, 130, 246, 0.4)',
                    '&:hover': { transform: 'translateY(-1px)', boxShadow: '0 15px 30px -8px rgba(59, 130, 246, 0.5)' },
                    transition: 'all 0.3s',
                  }}
                >
                  {language === 'zh' ? '立即升级' : 'Upgrade to Premium'}
                </Button>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* ─── How Co-Parents Use Kivity (replaces Testimonials) ─── */}
      <Box sx={{ py: 12, bgcolor: isDarkMode ? '#0f172a' : '#f8fafc' }}>
        <Container maxWidth="lg">
          <Box textAlign="center" mb={8}>
            <Typography variant="overline" color="primary" fontWeight={700} letterSpacing={1.2}>
              {language === 'zh' ? '使用流程' : 'CO-PARENTING FLOW'}
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 800, mt: 1, fontSize: { xs: '2rem', md: '2.75rem' } }}>
              {language === 'zh' ? '共同家长如何使用 Kivity' : 'How co-parents use Kivity'}
            </Typography>
          </Box>

          <Grid container spacing={4}>
            {coParentSteps.map((step, idx) => (
              <Grid item xs={12} md={4} key={idx}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 4,
                    borderRadius: 6,
                    height: '100%',
                    border: `1px solid ${isDarkMode ? alpha('#ffffff', 0.1) : alpha('#000', 0.06)}`,
                    background: isDarkMode ? alpha('#ffffff', 0.03) : '#ffffff',
                    transition: 'all 0.3s',
                    '&:hover': {
                      borderColor: alpha(step.color, 0.4),
                      boxShadow: `0 20px 40px -15px ${alpha(step.color, 0.2)}`,
                      transform: 'translateY(-4px)',
                    },
                  }}
                >
                  <Box sx={{
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    bgcolor: alpha(step.color, 0.12),
                    color: step.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mb: 3,
                    position: 'relative',
                  }}>
                    {step.icon}
                    <Box sx={{
                      position: 'absolute',
                      top: -6,
                      right: -6,
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      bgcolor: step.color,
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                    }}>
                      {step.num}
                    </Box>
                  </Box>
                  <Typography variant="h5" fontWeight={700} gutterBottom>
                    {step.title}
                  </Typography>
                  <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                    {step.desc}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* ─── Trust / Security ─── */}
      <Box sx={{ py: 10, bgcolor: isDarkMode ? '#1e293b' : 'white' }}>
        <Container maxWidth="lg">
          <Box textAlign="center" mb={6}>
            <Typography variant="overline" color="primary" fontWeight={700} letterSpacing={1.2}>
              {language === 'zh' ? '安全与隐私' : 'SECURITY & PRIVACY'}
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 800, mt: 1, fontSize: { xs: '1.75rem', md: '2.5rem' } }}>
              {language === 'zh' ? '您的家庭数据，受到保护' : 'Your family data, protected'}
            </Typography>
          </Box>
          <Grid container spacing={4}>
            {trustSignals.map((signal, idx) => (
              <Grid item xs={12} md={4} key={idx}>
                <Stack direction="row" spacing={3} alignItems="flex-start">
                  <Avatar sx={{
                    bgcolor: alpha(signal.color, 0.12),
                    color: signal.color,
                    width: 56,
                    height: 56,
                    flexShrink: 0,
                  }}>
                    {signal.icon}
                  </Avatar>
                  <Box>
                    <Typography variant="h6" fontWeight={700} gutterBottom>{signal.title}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                      {signal.desc}
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* ─── Footer CTA ─── */}
      <Box sx={{ py: 14, textAlign: 'center', position: 'relative' }}>
        <Container maxWidth="md">
          <Typography variant="h2" sx={{ fontWeight: 800, mb: 3 }}>
            {language === 'zh' ? '准备好整理家庭日程了吗？' : "Ready to organise your family's schedule?"}
          </Typography>
          <Typography variant="h5" color="text.secondary" sx={{ mb: 6, lineHeight: 1.6 }}>
            {language === 'zh'
              ? '免费加入，管理孩子活动，与共同家长实时同步，轻松应对家庭日程。'
              : 'Join free to manage children\'s activities, sync with your co-parent in real time, and bring calm to your family calendar.'}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} justifyContent="center" alignItems="center">
            <Button
              onClick={handleGetStarted}
              variant="contained"
              size="large"
              sx={{
                fontSize: '1.2rem',
                fontWeight: 700,
                px: 6,
                py: 2,
                borderRadius: '50px',
                background: 'linear-gradient(135deg, #3B82F6 0%, #10B981 100%)',
                color: 'white',
                boxShadow: '0 10px 25px -5px rgba(59, 130, 246, 0.4)',
                '&:hover': {
                  transform: 'scale(1.05)',
                  boxShadow: '0 20px 30px -10px rgba(16, 185, 129, 0.5)',
                },
                transition: 'all 0.3s',
                textTransform: 'none',
              }}
            >
              {language === 'zh' ? '免费开始使用' : 'Get Started Free'}
            </Button>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {language === 'zh' ? '无需信用卡 · 随时可用' : 'No credit card required · Free plan available'}
            </Typography>
          </Stack>
        </Container>
      </Box>

      <Footer />

      <style>{`
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
          100% { transform: translateY(0px); }
        }
      `}</style>
      </Box>{/* end content wrapper */}
    </Box>
  );
};

export default LandingPage;
