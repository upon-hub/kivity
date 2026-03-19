import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Typography,
  Card,
  CardContent,
  useTheme,
  alpha,
  Stack,
  Chip,
  Divider,
} from '@mui/material';
import {
  Security as SecurityIcon,
  CheckCircle as CheckCircleIcon,
  ArrowForward as ArrowForwardIcon,
  Star as StarIcon,
  CalendarToday as CalendarTodayIcon,
  SyncAlt as SyncAltIcon,
  ChildCare as ChildCareIcon,
  VisibilityOff as VisibilityOffIcon,
  Devices as DevicesIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../components/Logo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import Footer from '../components/Footer';

// ─── Mock UI Panel Components ────────────────────────────────────────────────

const CalendarPanel: React.FC = () => {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const events = [
    { day: 1, label: 'Sophie — Soccer', color: '#3B82F6' },
    { day: 2, label: 'Liam — Piano', color: '#10B981' },
    { day: 4, label: 'Emma — Dance', color: '#8B5CF6' },
    { day: 5, label: 'Sophie — Swimming', color: '#3B82F6' },
  ];
  return (
    <Box
      sx={{
        background: '#1e293b',
        borderRadius: '20px',
        p: 2.5,
        minHeight: { xs: 220, md: 300 },
        border: '1px solid rgba(255,255,255,0.1)',
      }}
    >
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        This Week
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5, mt: 1 }}>
        {days.map((d) => (
          <Typography key={d} variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', textAlign: 'center', fontSize: '0.65rem' }}>
            {d}
          </Typography>
        ))}
      </Box>
      <Stack spacing={1} sx={{ mt: 1.5 }}>
        {events.map((ev, i) => (
          <Box
            key={i}
            sx={{
              background: alpha(ev.color, 0.2),
              border: `1px solid ${alpha(ev.color, 0.4)}`,
              borderLeft: `3px solid ${ev.color}`,
              borderRadius: '6px',
              px: 1.5,
              py: 0.75,
            }}
          >
            <Typography variant="caption" sx={{ color: '#fff', fontSize: '0.75rem', fontWeight: 500 }}>
              {ev.label}
            </Typography>
          </Box>
        ))}
      </Stack>
    </Box>
  );
};

const CoParentPanel: React.FC = () => (
  <Box
    sx={{
      background: '#1e293b',
      borderRadius: '20px',
      p: 2.5,
      minHeight: { xs: 220, md: 300 },
      border: '1px solid rgba(255,255,255,0.1)',
    }}
  >
    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
      Co-Parent Sync
    </Typography>
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 2 }}>
      <Box sx={{ textAlign: 'center' }}>
        <Box sx={{ width: 48, height: 48, borderRadius: '50%', background: '#3B82F6', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 0.5 }}>
          <Typography sx={{ color: '#fff', fontWeight: 700 }}>A</Typography>
        </Box>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem' }}>Household 1</Typography>
      </Box>
      <Box sx={{ flex: 1, mx: 2, position: 'relative', height: 2 }}>
        <Box sx={{ height: 2, background: 'linear-gradient(90deg, #3B82F6, #10B981)', borderRadius: 1 }} />
        <Chip
          label="Synced"
          size="small"
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            backgroundColor: '#10B981',
            color: '#fff',
            fontSize: '0.6rem',
            height: 20,
          }}
        />
      </Box>
      <Box sx={{ textAlign: 'center' }}>
        <Box sx={{ width: 48, height: 48, borderRadius: '50%', background: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 0.5 }}>
          <Typography sx={{ color: '#fff', fontWeight: 700 }}>B</Typography>
        </Box>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem' }}>Household 2</Typography>
      </Box>
    </Box>
    <Box
      sx={{
        mt: 2,
        background: alpha('#3B82F6', 0.15),
        border: `1px solid ${alpha('#3B82F6', 0.3)}`,
        borderRadius: '8px',
        p: 1.5,
      }}
    >
      <Typography variant="caption" sx={{ color: '#fff', fontSize: '0.75rem', fontWeight: 600 }}>Sophie — Soccer Saturday 10am</Typography>
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.7rem', display: 'block', mt: 0.25 }}>
        Both households updated
      </Typography>
    </Box>
  </Box>
);

const TaskPanel: React.FC = () => {
  const tasks = [
    { label: 'Homework — Sophie', done: true, color: '#3B82F6' },
    { label: 'Pack swim bag — Liam', done: true, color: '#10B981' },
    { label: 'Piano practice — Emma', done: false, color: '#8B5CF6' },
    { label: 'Read 20 mins — Sophie', done: false, color: '#3B82F6' },
  ];
  return (
    <Box
      sx={{
        background: '#1e293b',
        borderRadius: '20px',
        p: 2.5,
        minHeight: { xs: 220, md: 300 },
        border: '1px solid rgba(255,255,255,0.1)',
      }}
    >
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        Today's Tasks
      </Typography>
      <Stack spacing={1} sx={{ mt: 1.5 }}>
        {tasks.map((task, i) => (
          <Box
            key={i}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              background: alpha('#fff', 0.04),
              borderRadius: '8px',
              px: 1.5,
              py: 0.75,
            }}
          >
            <Box
              sx={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                border: `2px solid ${task.color}`,
                background: task.done ? task.color : 'transparent',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {task.done && <CheckCircleIcon sx={{ fontSize: 12, color: '#fff' }} />}
            </Box>
            <Typography
              variant="caption"
              sx={{
                color: task.done ? 'rgba(255,255,255,0.4)' : '#fff',
                fontSize: '0.75rem',
                textDecoration: task.done ? 'line-through' : 'none',
              }}
            >
              {task.label}
            </Typography>
          </Box>
        ))}
      </Stack>
    </Box>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const { language } = useLanguage();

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

  const scrollToFeatures = () => {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToPricing = () => {
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
  };

  // ─── Z-Pattern Feature Sections ───────────────────────────────────────────

  const featureSections = [
    {
      eyebrow: language === 'zh' ? '家庭日历' : 'YOUR FAMILY CALENDAR',
      heading: language === 'zh' ? '一眼看清整周安排。' : 'See your whole week at a glance.',
      bullets: language === 'zh'
        ? [
            '月/周/日视图，支持拖放排程',
            '按孩子颜色编码，一目了然',
            '活动冲突在发生前自动预警',
          ]
        : [
            'Month, week, and day views with drag-and-drop',
            'Colour-coded by child for instant recognition',
            'Conflicts flagged before they happen',
          ],
      panel: <CalendarPanel />,
      reverse: false,
      bg: isDarkMode ? theme.palette.background.paper : '#ffffff',
    },
    {
      eyebrow: language === 'zh' ? '共同家长协作' : 'CO-PARENT COORDINATION',
      heading: language === 'zh' ? '两个家庭，一个共享真相。' : 'Both households, one shared truth.',
      bullets: language === 'zh'
        ? [
            '一封邮件即可邀请共同家长',
            '每次更新即时同步',
            '无需群聊，无版本冲突',
          ]
        : [
            'Invite your co-parent with one email',
            'Every update syncs instantly',
            'No group chats, no version conflicts',
          ],
      panel: <CoParentPanel />,
      reverse: true,
      bg: isDarkMode ? alpha(theme.palette.background.paper, 0.5) : '#f8fafc',
    },
    {
      eyebrow: language === 'zh' ? '任务与日常' : 'TASKS & ROUTINES',
      heading: language === 'zh' ? '家务、作业、日常——全程追踪。' : 'Chores, homework, routines — all tracked.',
      bullets: language === 'zh'
        ? [
            '为每个孩子设置重复任务列表',
            '孩子完成后可自行打勾',
            '家长实时查看完成情况',
          ]
        : [
            'Repeating task lists per child',
            'Kids check off as they go',
            'Parents see completion in real time',
          ],
      panel: <TaskPanel />,
      reverse: false,
      bg: isDarkMode ? theme.palette.background.paper : '#ffffff',
    },
  ];

  // ─── Pricing Tiers ────────────────────────────────────────────────────────

  const pricingTiers = [
    {
      name: language === 'zh' ? '入门版' : 'Starter',
      price: language === 'zh' ? '免费' : 'Free',
      period: '',
      features: language === 'zh'
        ? ['最多2名孩子', '完整日历功能', '冲突检测', 'PDF导出']
        : ['Up to 2 children', 'Full calendar', 'Conflict detection', 'PDF export'],
      cta: language === 'zh' ? '免费开始' : 'Get Started Free',
      path: '/register',
      highlight: false,
      chipLabel: null,
    },
    {
      name: language === 'zh' ? '家庭版' : 'Family',
      price: '$6.99',
      period: language === 'zh' ? 'NZD / 年' : 'NZD / year',
      features: language === 'zh'
        ? ['无限孩子数量', '共同家长同步', '共享活动', '优先支持']
        : ['Unlimited children', 'Co-parent sync', 'Shared activities', 'Priority support'],
      cta: language === 'zh' ? '立即订阅' : 'Subscribe',
      path: '/premium-upgrade',
      highlight: true,
      chipLabel: language === 'zh' ? '最受欢迎' : 'MOST POPULAR',
    },
    {
      name: language === 'zh' ? '家庭增强版' : 'Family+',
      price: '$19.99',
      period: language === 'zh' ? 'NZD 一次性' : 'NZD one-time',
      features: language === 'zh'
        ? ['包含所有家庭版功能', '任务与家务追踪', '购物清单', '家庭消息', '终身使用']
        : ['Everything in Family', 'Tasks & chores tracking', 'Grocery list', 'Family messaging', 'Lifetime access'],
      cta: language === 'zh' ? '一次购买' : 'Buy Once',
      path: '/premium-upgrade',
      highlight: false,
      chipLabel: null,
    },
  ];

  // ─── Trust Signals ────────────────────────────────────────────────────────

  const trustSignals = [
    {
      icon: <SecurityIcon sx={{ fontSize: 36 }} />,
      title: language === 'zh' ? '您的数据受到保护' : 'Your Data is Protected',
      desc: language === 'zh'
        ? '端到端加密，行级安全策略，您的家庭信息永远安全。'
        : 'End-to-end encryption, row-level security. Your family data is never shared or sold.',
      color: '#3B82F6',
    },
    {
      icon: <VisibilityOffIcon sx={{ fontSize: 36 }} />,
      title: language === 'zh' ? '零广告' : 'Zero Ads. Ever.',
      desc: language === 'zh'
        ? '我们不投放广告，不追踪您，也不出售您的信息。'
        : 'No ads, no tracking, no data selling. You pay once and own the experience.',
      color: '#10B981',
    },
    {
      icon: <DevicesIcon sx={{ fontSize: 36 }} />,
      title: language === 'zh' ? '全平台可用' : 'Works on Every Device',
      desc: language === 'zh'
        ? '网页、iOS、Android均可使用。一个账户，全平台同步。'
        : 'Web, iOS, and Android. One account syncs across all your devices instantly.',
      color: '#8B5CF6',
    },
  ];

  // ─── Steps ────────────────────────────────────────────────────────────────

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
        : 'Invite your co-parent and both households share the schedule in real time.',
      color: '#8B5CF6',
    },
  ];

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: isDarkMode ? '#0f172a' : '#ffffff' }}>

      {/* ── NAV ── */}
      <Box
        sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1100,
          transition: 'all 0.3s ease',
          backgroundColor: scrolled
            ? isDarkMode
              ? 'rgba(15, 23, 42, 0.9)'
              : 'rgba(255, 255, 255, 0.9)'
            : 'transparent',
          backdropFilter: scrolled ? 'blur(20px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(20px)' : 'none',
          borderBottom: scrolled ? `1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}` : 'none',
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              py: 1.5,
            }}
          >
            <Logo variant="large" showText />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
              <Button
                onClick={scrollToPricing}
                sx={{
                  display: { xs: 'none', md: 'inline-flex' },
                  color: scrolled
                    ? isDarkMode ? '#fff' : '#374151'
                    : '#fff',
                  fontWeight: 500,
                  fontSize: '0.9rem',
                  textTransform: 'none',
                  '&:hover': { background: 'rgba(255,255,255,0.1)' },
                }}
              >
                {language === 'zh' ? '价格' : 'Pricing'}
              </Button>

              <LanguageSwitcher />

              <Button
                component={RouterLink}
                to="/login"
                variant="outlined"
                size="small"
                sx={{
                  borderColor: scrolled
                    ? isDarkMode ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.2)'
                    : 'rgba(255,255,255,0.5)',
                  color: scrolled
                    ? isDarkMode ? '#fff' : '#374151'
                    : '#fff',
                  '&:hover': {
                    borderColor: scrolled
                      ? isDarkMode ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.4)'
                      : 'rgba(255,255,255,0.8)',
                    background: 'rgba(255,255,255,0.1)',
                  },
                }}
              >
                {language === 'zh' ? '登录' : 'Login'}
              </Button>

              <Button
                component={RouterLink}
                to="/register"
                variant="contained"
                size="small"
                sx={{ fontWeight: 600 }}
              >
                {language === 'zh' ? '免费注册' : 'Sign Up Free'}
              </Button>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* ── HERO ── */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 60%, #0f2a3f 100%)',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          pt: { xs: 10, md: 8 },
          pb: { xs: 8, md: 10 },
          opacity: heroVisible ? 1 : 0,
          transition: 'opacity 0.6s ease',
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              alignItems: 'center',
              gap: { xs: 5, md: 8 },
            }}
          >
            {/* Left: text */}
            <Box sx={{ flex: 1 }}>
              <Chip
                label={language === 'zh' ? '家庭日程管理，简单高效' : 'FAMILY SCHEDULING MADE SIMPLE'}
                size="small"
                sx={{
                  background: 'rgba(59,130,246,0.2)',
                  color: '#93c5fd',
                  border: '1px solid rgba(59,130,246,0.3)',
                  fontWeight: 600,
                  letterSpacing: '0.05em',
                  mb: 3,
                  fontSize: '0.7rem',
                }}
              />

              <Typography
                variant="h1"
                sx={{
                  color: '#ffffff',
                  fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' },
                  fontWeight: 800,
                  lineHeight: 1.15,
                  mb: 2.5,
                }}
              >
                {language === 'zh'
                  ? '不再来回传递日程。'
                  : 'Stop texting schedules back and forth.'}
              </Typography>

              <Typography
                variant="h6"
                sx={{
                  color: 'rgba(255,255,255,0.7)',
                  fontWeight: 400,
                  lineHeight: 1.6,
                  mb: 4,
                  maxWidth: 520,
                }}
              >
                {language === 'zh'
                  ? 'Kivity 为两个家庭提供一个共享日历——实时更新，无误解，不遗漏任何活动。'
                  : 'Kivity gives both households one shared calendar — updated in real time, no miscommunication, no missed activities.'}
              </Typography>

              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 4 }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => navigate('/register')}
                  endIcon={<ArrowForwardIcon />}
                  sx={{
                    px: 3.5,
                    py: 1.5,
                    fontSize: '1rem',
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #3B82F6, #2563EB)',
                    '&:hover': { background: 'linear-gradient(135deg, #2563EB, #1d4ed8)' },
                  }}
                >
                  {language === 'zh' ? '免费开始 — 无需信用卡' : 'Start Free — No Credit Card'}
                </Button>

                <Button
                  variant="outlined"
                  size="large"
                  onClick={scrollToFeatures}
                  sx={{
                    px: 3,
                    py: 1.5,
                    fontSize: '1rem',
                    borderColor: 'rgba(255,255,255,0.3)',
                    color: '#fff',
                    '&:hover': { borderColor: 'rgba(255,255,255,0.6)', background: 'rgba(255,255,255,0.05)' },
                  }}
                >
                  {language === 'zh' ? '了解功能' : 'See How It Works'}
                </Button>
              </Box>

              {/* Social proof row */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <StarIcon key={i} sx={{ color: '#FBBF24', fontSize: 16 }} />
                ))}
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', ml: 1, fontSize: '0.8rem' }}>
                  {language === 'zh'
                    ? '受到新西兰、澳大利亚及更多地区家庭的信赖 · 支持 iOS、Android、网页'
                    : 'Trusted by families in NZ, AU & beyond  ·  Works on iOS, Android, Web'}
                </Typography>
              </Box>
            </Box>

            {/* Right: mock app panel */}
            <Box sx={{ flex: 1, maxWidth: { xs: '100%', md: 480 }, width: '100%' }}>
              <CalendarPanel />
            </Box>
          </Box>
        </Container>
      </Box>

      {/* ── Z-PATTERN FEATURES ── */}
      <Box id="features">
        {featureSections.map((section, idx) => (
          <Box key={idx} sx={{ backgroundColor: section.bg, py: { xs: 8, md: 10 } }}>
            <Container maxWidth="lg">
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: {
                    xs: 'column',
                    md: section.reverse ? 'row-reverse' : 'row',
                  },
                  alignItems: 'center',
                  gap: { xs: 5, md: 8 },
                }}
              >
                {/* Text block */}
                <Box sx={{ flex: 1 }}>
                  <Typography
                    variant="overline"
                    sx={{
                      color: theme.palette.primary.main,
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      fontSize: '0.7rem',
                      display: 'block',
                      mb: 1.5,
                    }}
                  >
                    {section.eyebrow}
                  </Typography>

                  <Typography
                    variant="h3"
                    sx={{
                      fontWeight: 700,
                      mb: 3,
                      color: isDarkMode ? '#fff' : '#0f172a',
                      fontSize: { xs: '1.6rem', md: '2rem' },
                    }}
                  >
                    {section.heading}
                  </Typography>

                  <Stack spacing={1.5}>
                    {section.bullets.map((bullet, bi) => (
                      <Box key={bi} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                        <CheckCircleIcon sx={{ color: theme.palette.primary.main, fontSize: 20, mt: 0.15, flexShrink: 0 }} />
                        <Typography variant="body1" sx={{ color: isDarkMode ? 'rgba(255,255,255,0.8)' : '#374151' }}>
                          {bullet}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </Box>

                {/* Panel block */}
                <Box sx={{ flex: 1, maxWidth: { xs: '100%', md: 460 }, width: '100%' }}>
                  {section.panel}
                </Box>
              </Box>
            </Container>
          </Box>
        ))}
      </Box>

      {/* ── SOCIAL PROOF ── */}
      <Box sx={{ backgroundColor: isDarkMode ? alpha('#1e293b', 0.8) : '#f1f5f9', py: { xs: 8, md: 10 } }}>
        <Container maxWidth="lg">
          {/* Stats strip */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              gap: { xs: 2, md: 6 },
              flexWrap: 'wrap',
              mb: 6,
            }}
          >
            {[
              language === 'zh' ? '10,000+ 个家庭已井然有序' : '10,000+ families organised',
              language === 'zh' ? '家庭间实时同步' : 'Real-time sync across households',
              language === 'zh' ? '零广告。永远' : 'Zero ads. Ever.',
            ].map((stat, i) => (
              <Typography
                key={i}
                variant="body2"
                sx={{
                  color: isDarkMode ? 'rgba(255,255,255,0.6)' : '#64748b',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                {stat}
              </Typography>
            ))}
          </Box>

          {/* Testimonials */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
              gap: 3,
            }}
          >
            {[
              {
                quote: language === 'zh'
                  ? '\u201c\u7ec8\u4e8e\u4e0d\u518d\u95ee\u300c\u4f60\u6536\u5230\u6211\u7684\u6d88\u606f\u4e86\u5417\u300d\u2014\u2014\u6211\u4eec\u73b0\u5728\u770b\u7684\u662f\u540c\u4e00\u4e2a\u65e5\u5386\u3002\u201d'
                  : '"Finally stopped the \u201cdid you get my message?\u201d loop with my ex. We both see the same calendar now."',
                author: 'Sarah M.',
                location: language === 'zh' ? '\u5965\u514b\u5170' : 'Auckland',
              },
              {
                quote: language === 'zh'
                  ? '\u201c\u989c\u8272\u7f16\u7801\u592a\u597d\u7528\u4e86\u3002\u4e00\u773c\u5c31\u80fd\u770b\u51fa\u662f\u54ea\u4e2a\u5b69\u5b50\u7684\u6d3b\u52a8\u3002\u201d'
                  : '"Colour-coded kids was a game-changer. I know at a glance whose activity is whose."',
                author: 'James T.',
                location: language === 'zh' ? '\u60e0\u7075\u987f' : 'Wellington',
              },
              {
                quote: language === 'zh'
                  ? '\u201c\u6bcf\u5929\u90fd\u5728\u7528\uff0c\u53ea\u9700\u4e00\u6b21\u6027\u4ed8\u6b3e\u3002\u8fd9\u662f\u6211\u82b1\u8fc7\u6700\u503c\u7684$19.99\u3002\u201d'
                  : '"One-time payment for something I use every day. Best $19.99 I\u2019ve ever spent."',
                author: 'Priya K.',
                location: language === 'zh' ? '\u6089\u5c3c' : 'Sydney',
              },
            ].map((testimonial, i) => (
              <Card key={i} sx={{ p: 0 }}>
                <CardContent>
                  <Box sx={{ display: 'flex', mb: 1.5 }}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <StarIcon key={s} sx={{ color: '#FBBF24', fontSize: 16 }} />
                    ))}
                  </Box>
                  <Typography
                    variant="body2"
                    sx={{ color: isDarkMode ? 'rgba(255,255,255,0.85)' : '#374151', fontStyle: 'italic', lineHeight: 1.6, mb: 2 }}
                  >
                    {testimonial.quote}
                  </Typography>
                  <Typography variant="caption" sx={{ color: isDarkMode ? 'rgba(255,255,255,0.5)' : '#64748b', fontWeight: 600 }}>
                    — {testimonial.author}, {testimonial.location}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>
        </Container>
      </Box>

      {/* ── HOW IT WORKS ── */}
      <Box sx={{ backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', py: { xs: 6, md: 6 } }}>
        <Container maxWidth="lg">
          <Typography
            variant="h2"
            sx={{ textAlign: 'center', fontWeight: 700, mb: 1, color: isDarkMode ? '#fff' : '#0f172a' }}
          >
            {language === 'zh' ? '如何使用' : 'How It Works'}
          </Typography>
          <Typography
            variant="body1"
            sx={{ textAlign: 'center', color: isDarkMode ? 'rgba(255,255,255,0.6)' : '#64748b', mb: 5 }}
          >
            {language === 'zh' ? '三步开始，几分钟内搞定。' : 'Three steps. Up and running in minutes.'}
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
              gap: 3,
            }}
          >
            {steps.map((step, i) => (
              <Box key={i} sx={{ textAlign: 'center', px: 2 }}>
                <Box
                  sx={{
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    background: alpha(step.color, 0.12),
                    border: `2px solid ${alpha(step.color, 0.3)}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 2,
                    color: step.color,
                  }}
                >
                  {step.icon}
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 1, color: isDarkMode ? '#fff' : '#0f172a' }}>
                  {step.title}
                </Typography>
                <Typography variant="body2" sx={{ color: isDarkMode ? 'rgba(255,255,255,0.6)' : '#64748b', lineHeight: 1.6 }}>
                  {step.desc}
                </Typography>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      {/* ── PRICING ── */}
      <Box
        id="pricing"
        sx={{ backgroundColor: isDarkMode ? alpha('#1e293b', 0.6) : '#f8fafc', py: { xs: 8, md: 10 } }}
      >
        <Container maxWidth="lg">
          <Typography
            variant="h2"
            sx={{ textAlign: 'center', fontWeight: 700, mb: 1, color: isDarkMode ? '#fff' : '#0f172a' }}
          >
            {language === 'zh' ? '简单透明的定价' : 'Simple, transparent pricing'}
          </Typography>
          <Typography
            variant="body1"
            sx={{ textAlign: 'center', color: isDarkMode ? 'rgba(255,255,255,0.6)' : '#64748b', mb: 6 }}
          >
            {language === 'zh' ? '从免费开始，按需升级。' : 'Start free. Upgrade when you need more.'}
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
              gap: 3,
              alignItems: 'stretch',
            }}
          >
            {pricingTiers.map((tier, i) => (
              <Box
                key={i}
                sx={{
                  position: 'relative',
                  transform: tier.highlight ? { md: 'scale(1.02)' } : 'none',
                }}
              >
                {tier.chipLabel && (
                  <Chip
                    label={tier.chipLabel}
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: -12,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      zIndex: 1,
                      backgroundColor: theme.palette.primary.main,
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: '0.65rem',
                      letterSpacing: '0.05em',
                    }}
                  />
                )}
                <Card
                  sx={{
                    height: '100%',
                    border: tier.highlight
                      ? `2px solid ${theme.palette.primary.main}`
                      : undefined,
                    boxShadow: tier.highlight
                      ? `0 8px 32px ${alpha(theme.palette.primary.main, 0.2)}`
                      : undefined,
                  }}
                >
                  <CardContent sx={{ p: '24px !important' }}>
                    <Typography variant="h5" sx={{ fontWeight: 700, mb: 1, color: isDarkMode ? '#fff' : '#0f172a' }}>
                      {tier.name}
                    </Typography>

                    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, mb: 0.5 }}>
                      <Typography
                        sx={{
                          fontSize: '2.25rem',
                          fontWeight: 800,
                          color: tier.highlight ? theme.palette.primary.main : isDarkMode ? '#fff' : '#0f172a',
                        }}
                      >
                        {tier.price}
                      </Typography>
                      {tier.period && (
                        <Typography variant="caption" sx={{ color: isDarkMode ? 'rgba(255,255,255,0.5)' : '#64748b' }}>
                          {tier.period}
                        </Typography>
                      )}
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    <Stack spacing={1.25} sx={{ mb: 3 }}>
                      {tier.features.map((f, fi) => (
                        <Box key={fi} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <CheckCircleIcon sx={{ color: theme.palette.success.main, fontSize: 18, flexShrink: 0 }} />
                          <Typography variant="body2" sx={{ color: isDarkMode ? 'rgba(255,255,255,0.8)' : '#374151' }}>
                            {f}
                          </Typography>
                        </Box>
                      ))}
                    </Stack>

                    <Button
                      variant={tier.highlight ? 'contained' : 'outlined'}
                      fullWidth
                      component={RouterLink}
                      to={tier.path}
                      sx={{ fontWeight: 600 }}
                    >
                      {tier.cta}
                    </Button>
                  </CardContent>
                </Card>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      {/* ── TRUST / SECURITY ── */}
      <Box sx={{ backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', py: { xs: 6, md: 6 } }}>
        <Container maxWidth="lg">
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
              gap: 4,
            }}
          >
            {trustSignals.map((signal, i) => (
              <Box key={i} sx={{ textAlign: 'center' }}>
                <Box sx={{ color: signal.color, mb: 1.5 }}>
                  {signal.icon}
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, color: isDarkMode ? '#fff' : '#0f172a' }}>
                  {signal.title}
                </Typography>
                <Typography variant="body2" sx={{ color: isDarkMode ? 'rgba(255,255,255,0.6)' : '#64748b', lineHeight: 1.6 }}>
                  {signal.desc}
                </Typography>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      {/* ── FOOTER CTA ── */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 60%, #0f2a3f 100%)',
          py: { xs: 8, md: 10 },
          textAlign: 'center',
        }}
      >
        <Container maxWidth="md">
          <Typography
            variant="h2"
            sx={{ color: '#fff', fontWeight: 800, mb: 2, fontSize: { xs: '1.75rem', md: '2.5rem' } }}
          >
            {language === 'zh' ? '准备好终结日程混乱了吗？' : 'Ready to end the scheduling chaos?'}
          </Typography>

          <Typography
            variant="h6"
            sx={{ color: 'rgba(255,255,255,0.65)', fontWeight: 400, mb: 4 }}
          >
            {language === 'zh'
              ? '无需信用卡 · 随时取消 · 全设备可用'
              : 'No credit card · Cancel anytime · Works on every device'}
          </Typography>

          <Button
            variant="contained"
            size="large"
            onClick={() => navigate('/register')}
            endIcon={<ArrowForwardIcon />}
            sx={{
              px: 4,
              py: 1.75,
              fontSize: '1.1rem',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #3B82F6, #2563EB)',
              '&:hover': { background: 'linear-gradient(135deg, #2563EB, #1d4ed8)' },
            }}
          >
            {language === 'zh' ? '立即免费开始' : 'Start Free Today'}
          </Button>
        </Container>
      </Box>

      <Footer />
    </Box>
  );
};

export default LandingPage;
