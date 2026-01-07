import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  useMediaQuery,
  alpha,
  Stack,
  Chip,
  Paper,
  Fade,
  Slide,
  Dialog,
  IconButton,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Notifications as NotificationsIcon,
  People as PeopleIcon,
  ChildCare as ChildCareIcon,
  Star as StarIcon,
  CheckCircle as CheckIcon,
  Close as CloseIcon,
  PlayCircle as PlayIcon,
  Security as SecurityIcon,
  Speed as SpeedIcon,
  Sync as SyncIcon,
  Psychology as PsychologyIcon,
  EmojiEvents as TrophyIcon,
  Verified as VerifiedIcon,
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
  ShoppingCart as ShoppingCartIcon,
  NewReleases as NewReleasesIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../components/Logo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';

// These will be translated using the t() function

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isDarkMode = theme.palette.mode === 'dark';
  const { t, language } = useLanguage();

  const [demoOpen, setDemoOpen] = useState(false);
  const [heroVisible, setHeroVisible] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);
  const [animatedStat, setAnimatedStat] = useState(0);

  // Pain points - translated
  const painPoints = [
    {
      icon: '📝',
      title: language === 'zh' ? '便条纸到处都是？' : 'Sticky notes everywhere?',
      desc: language === 'zh' ? '日程散落在冰箱、手机和笔记本上' : 'Schedules scattered across fridge, phone, and notebooks',
    },
    {
      icon: '😰',
      title: language === 'zh' ? '又忘记接孩子时间了？' : 'Forgot pickup time again?',
      desc: language === 'zh' ? '错过活动和迟到造成压力' : 'Missed activities and late arrivals cause stress',
    },
    {
      icon: '📱',
      title: language === 'zh' ? '每天给前任发10条消息？' : 'Texting co-parent 10x/day?',
      desc: language === 'zh' ? '不断来回确认谁做什么' : 'Constant back-and-forth about who does what',
    },
    {
      icon: '🤯',
      title: language === 'zh' ? '心理负担太重？' : 'Mental load overwhelming?',
      desc: language === 'zh' ? '跟踪多个孩子的日程令人疲惫' : "Keeping track of multiple kids' schedules is exhausting",
    },
  ];

  // Stats - translated
  const stats = [
    { number: '2,500+', label: language === 'zh' ? '活跃家庭' : 'Active Families' },
    { number: '15,000+', label: language === 'zh' ? '已安排活动' : 'Activities Scheduled' },
    { number: language === 'zh' ? '5小时' : '5hrs', label: language === 'zh' ? '每周节省' : 'Saved Weekly' },
    { number: '98%', label: language === 'zh' ? '家长满意度' : 'Parent Satisfaction' },
  ];

  // Trust badges - translated
  const trustBadges = [
    { icon: <SecurityIcon />, text: language === 'zh' ? '银行级安全' : 'Bank-level Security' },
    { icon: <VerifiedIcon />, text: language === 'zh' ? '隐私优先' : 'Privacy First' },
    { icon: <SyncIcon />, text: language === 'zh' ? '实时同步' : 'Real-time Sync' },
    { icon: <SpeedIcon />, text: language === 'zh' ? '99.9%在线' : '99.9% Uptime' },
  ];

  // Testimonials - translated
  const testimonials = [
    {
      name: language === 'zh' ? '莎拉 M.' : 'Sarah M.',
      role: language === 'zh' ? '三个孩子的妈妈' : 'Mother of 3',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=faces&auto=format&q=80',
      quote: language === 'zh' ? '终于不再错过足球比赛了！Kivity让两个家庭完美同步。' : 'Finally, no more missed soccer games! Kivity keeps both households perfectly synced.',
      rating: 5,
    },
    {
      name: language === 'zh' ? '大卫 K.' : 'David K.',
      role: language === 'zh' ? '共育爸爸' : 'Co-parenting Dad',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=faces&auto=format&q=80',
      quote: language === 'zh' ? '冲突检测功能已经多次帮我们避免了重复预约孩子的活动。' : 'The conflict detection saved us from double-booking our kids multiple times already.',
      rating: 5,
    },
    {
      name: language === 'zh' ? '艾玛 L.' : 'Emma L.',
      role: language === 'zh' ? '单亲妈妈' : 'Single Mom',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=faces&auto=format&q=80',
      quote: language === 'zh' ? '一周内我就从混乱变得井井有条。模板让日程安排变得超快！' : 'I went from chaos to calm in one week. The templates make scheduling so fast!',
      rating: 5,
    },
  ];

  // Pricing - translated (ACCURATE to actual app features)
  const pricingTiers = [
    {
      name: language === 'zh' ? '免费版' : 'Free',
      price: language === 'zh' ? '' : '$0',
      period: language === 'zh' ? '永久免费' : 'forever',
      highlight: false,
      features: language === 'zh' ? [
        '最多2个孩子档案',
        '完整日历视图 (月/周/日)',
        '活动安排与重复活动',
        '智能冲突检测',
        'PDF日历导出',
        '家务表管理',
        '待办事项列表',
        '购物清单',
        '活动模板',
        '批量操作',
        '拖拽日程安排',
        '移动PWA访问',
        '明暗模式',
      ] : [
        'Up to 2 child profiles',
        'Full calendar views (Month/Week/Day)',
        'Activity scheduling with recurring',
        'Smart conflict detection',
        'PDF calendar exports',
        'Chore chart management',
        'To-do lists',
        'Grocery lists',
        'Activity templates',
        'Batch operations',
        'Drag & drop scheduling',
        'Mobile PWA access',
        'Light & dark modes',
      ],
      limitations: language === 'zh' ? [
        '无共育协调',
        '最多2个孩子',
      ] : [
        'No co-parent sharing',
        'Limited to 2 children',
      ],
      cta: language === 'zh' ? '免费开始' : 'Start Free',
    },
    {
      name: language === 'zh' ? '高级版' : 'Premium',
      price: '$4.99',
      period: language === 'zh' ? '一次性付款' : 'one-time',
      highlight: true,
      features: language === 'zh' ? [
        '免费版所有功能',
        '无限孩子档案',
        '共育协调',
        '邀请共同父母',
        '共享活动管理',
        '跨家庭同步',
        '共享家务表',
        '共享待办事项',
        '共享购物清单',
        '协调工具',
        '优先支持',
        '终身访问',
      ] : [
        'Everything in Free',
        'Unlimited child profiles',
        'Co-parent coordination',
        'Invite co-parents',
        'Shared activity management',
        'Cross-household sync',
        'Shared chore charts',
        'Shared to-do lists',
        'Shared grocery lists',
        'Coordination tools',
        'Priority support',
        'Lifetime access',
      ],
      limitations: [],
      cta: language === 'zh' ? '升级到高级版' : 'Upgrade to Premium',
    },
  ];

  // Demo activities - translated
  const demoActivities = [
    { child: language === 'zh' ? '小明' : 'Emma', activity: language === 'zh' ? '足球训练' : 'Soccer Practice', time: language === 'zh' ? '下午4:00' : '4:00 PM', color: '#06B6D4' },
    { child: language === 'zh' ? '小红' : 'Liam', activity: language === 'zh' ? '钢琴课' : 'Piano Lesson', time: language === 'zh' ? '下午3:30' : '3:30 PM', color: '#8B5CF6' },
    { child: language === 'zh' ? '小明' : 'Emma', activity: language === 'zh' ? '生日派对' : 'Birthday Party', time: language === 'zh' ? '下午2:00' : '2:00 PM', color: '#06B6D4' },
    { child: language === 'zh' ? '两个孩子' : 'Both', activity: language === 'zh' ? '牙医检查' : 'Dentist Checkup', time: language === 'zh' ? '上午10:00' : '10:00 AM', color: '#F59E0B' },
  ];

  useEffect(() => {
    setHeroVisible(true);
    const timer = setTimeout(() => setStatsVisible(true), 500);
    return () => clearTimeout(timer);
  }, []);

  // Animate stats counter
  useEffect(() => {
    if (statsVisible && animatedStat < 2500) {
      const timer = setTimeout(() => {
        setAnimatedStat(prev => Math.min(prev + 50, 2500));
      }, 10);
      return () => clearTimeout(timer);
    }
  }, [statsVisible, animatedStat]);

  const handleGetStarted = () => {
    navigate('/register');
  };

  const handleTryDemo = () => {
    setDemoOpen(true);
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: isDarkMode ? '#0f172a' : '#ffffff' }}>
      {/* Header */}
      <Box sx={{
        py: 2,
        px: { xs: 2, md: 3 },
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'sticky',
        top: 0,
        bgcolor: isDarkMode ? alpha('#0f172a', 0.95) : alpha('#ffffff', 0.95),
        backdropFilter: 'blur(10px)',
        zIndex: 100,
        borderBottom: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`
      }}>
        <Logo variant="large" showText />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 2 } }}>
          <Button
            onClick={handleTryDemo}
            variant="text"
            size={isMobile ? 'small' : 'medium'}
            startIcon={<PlayIcon />}
            sx={{
              color: '#06B6D4',
              fontWeight: 600,
              display: { xs: 'none', sm: 'flex' },
            }}
          >
            {language === 'zh' ? '试用演示' : 'Try Demo'}
          </Button>
          <Button
            component={RouterLink}
            to="/login"
            variant="outlined"
            size="small"
            sx={{
              borderColor: isDarkMode ? alpha('#ffffff', 0.3) : alpha('#000000', 0.3),
              color: isDarkMode ? '#ffffff' : '#000000',
              '&:hover': {
                borderColor: '#06B6D4',
                color: '#06B6D4',
                backgroundColor: alpha('#06B6D4', 0.1),
              },
              borderRadius: 2,
              px: { xs: 2, md: 3 },
            }}
          >
            {t('landing.header.login')}
          </Button>
          <LanguageSwitcher />
        </Box>
      </Box>

      {/* Hero Section - Emotional Storytelling */}
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 8 } }}>
        <Fade in={heroVisible} timeout={1000}>
          <Grid container spacing={4} alignItems="center" sx={{ mb: 8 }}>
            <Grid item xs={12} md={6}>
              <Box sx={{ textAlign: { xs: 'center', md: 'left' } }}>
                {/* Pain Point Hook */}
                <Typography
                  variant="h6"
                  sx={{
                    color: '#EF4444',
                    fontWeight: 600,
                    mb: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: { xs: 'center', md: 'flex-start' },
                    gap: 1,
                  }}
                >
                  <PsychologyIcon /> {language === 'zh' ? '听起来很熟悉？' : 'Sound Familiar?'}
                </Typography>

                <Typography
                  variant="h1"
                  component="h1"
                  sx={{
                    fontSize: { xs: '2rem', sm: '2.5rem', md: '3.5rem' },
                    fontWeight: 800,
                    mb: 3,
                    lineHeight: 1.2,
                    color: isDarkMode ? '#ffffff' : '#1f2937',
                  }}
                >
                  {language === 'zh' ? '告别' : 'Stop Drowning in'}{' '}
                  <Box
                    component="span"
                    sx={{
                      background: 'linear-gradient(135deg, #EF4444 0%, #F97316 100%)',
                      backgroundClip: 'text',
                      textFillColor: 'transparent',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    {language === 'zh' ? '日程混乱' : 'Schedule Chaos'}
                  </Box>
                </Typography>

                <Typography
                  variant="h5"
                  sx={{
                    mb: 4,
                    color: isDarkMode ? alpha('#ffffff', 0.8) : alpha('#000000', 0.7),
                    lineHeight: 1.6,
                    fontSize: { xs: '1rem', md: '1.25rem' },
                  }}
                >
                  {language === 'zh'
                    ? 'Kivity将您家庭分散的日程安排转变为'
                    : "Kivity transforms your family's scattered schedules into"}{' '}
                  <Box component="span" sx={{ fontWeight: 700, color: '#06B6D4' }}>
                    {language === 'zh' ? '井然有序' : 'organized harmony'}
                  </Box>
                  {language === 'zh'
                    ? '。不再错过活动。不再沟通不畅。只有内心的平静。'
                    : '. No more missed activities. No more communication breakdowns. Just peace of mind.'}
                </Typography>

                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={2}
                  sx={{ mb: 4, justifyContent: { xs: 'center', md: 'flex-start' } }}
                >
                  <Button
                    variant="contained"
                    size="large"
                    onClick={handleGetStarted}
                    sx={{
                      px: 4,
                      py: 1.5,
                      fontSize: '1.1rem',
                      fontWeight: 600,
                      borderRadius: 2,
                      background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: '0 10px 20px rgba(6, 182, 212, 0.3)',
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    {language === 'zh' ? '免费开始' : 'Get Started Free'}
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    onClick={handleTryDemo}
                    startIcon={<PlayIcon />}
                    sx={{
                      px: 4,
                      py: 1.5,
                      fontSize: '1.1rem',
                      fontWeight: 600,
                      borderRadius: 2,
                      borderColor: '#06B6D4',
                      color: '#06B6D4',
                      '&:hover': {
                        borderColor: '#0891B2',
                        backgroundColor: alpha('#06B6D4', 0.1),
                      },
                    }}
                  >
                    {language === 'zh' ? '试用互动演示' : 'Try Interactive Demo'}
                  </Button>
                </Stack>

                {/* Trust Indicator */}
                <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: { xs: 'center', md: 'flex-start' } }}>
                  <CheckIcon sx={{ color: '#10B981', fontSize: 18 }} />
                  {language === 'zh' ? '无需信用卡。永久免费计划可用。' : 'No credit card required. Free forever plan available.'}
                </Typography>
              </Box>
            </Grid>

            {/* Pain Points Grid */}
            <Grid item xs={12} md={6}>
              <Grid container spacing={2}>
                {painPoints.map((point, index) => (
                  <Grid item xs={6} key={index}>
                    <Slide in={heroVisible} direction="left" timeout={800 + index * 200}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 2.5,
                          borderRadius: 3,
                          border: `2px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
                          height: '100%',
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            borderColor: '#06B6D4',
                            transform: 'translateY(-4px)',
                            boxShadow: '0 10px 20px rgba(6, 182, 212, 0.15)',
                          },
                        }}
                      >
                        <Typography variant="h4" sx={{ mb: 1 }}>
                          {point.icon}
                        </Typography>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                          {point.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {point.desc}
                        </Typography>
                      </Paper>
                    </Slide>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Fade>

        {/* Social Proof Stats */}
        <Fade in={statsVisible} timeout={1000}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, md: 4 },
              mb: 8,
              borderRadius: 4,
              background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
              border: `1px solid ${alpha('#06B6D4', 0.2)}`,
            }}
          >
            <Grid container spacing={3} alignItems="center">
              {stats.map((stat, index) => (
                <Grid item xs={6} md={3} key={index}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography
                      variant="h3"
                      sx={{
                        fontWeight: 800,
                        color: '#06B6D4',
                        mb: 0.5,
                        fontSize: { xs: '1.75rem', md: '2.5rem' },
                      }}
                    >
                      {index === 0 ? `${animatedStat.toLocaleString()}+` : stat.number}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                      {stat.label}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Fade>

        {/* Trust Badges */}
        <Box sx={{ mb: 8 }}>
          <Grid container spacing={2} justifyContent="center">
            {trustBadges.map((badge, index) => (
              <Grid item xs={6} sm={3} key={index}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    textAlign: 'center',
                    borderRadius: 2,
                    border: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
                  }}
                >
                  <Box sx={{ color: '#10B981', mb: 1 }}>{badge.icon}</Box>
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>
                    {badge.text}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* New Features Section */}
        <Box sx={{ mb: 10 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Chip
              icon={<NewReleasesIcon />}
              label={t('landing.newFeatures.badge')}
              sx={{
                mb: 2,
                bgcolor: '#EC4899',
                color: 'white',
                fontWeight: 700,
                fontSize: '0.875rem',
                px: 2,
                py: 0.5,
              }}
            />
            <Typography
              variant="h2"
              sx={{
                fontSize: { xs: '1.75rem', md: '3rem' },
                fontWeight: 700,
                mb: 2,
              }}
            >
              {t('landing.newFeatures.title')}
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: 'text.secondary',
                maxWidth: '700px',
                mx: 'auto',
              }}
            >
              {t('landing.newFeatures.subtitle')}
            </Typography>
          </Box>

          <Grid container spacing={4}>
            {[
              {
                key: 'chores',
                icon: <AssignmentIcon sx={{ fontSize: 48, color: '#06B6D4' }} />,
                title: t('landing.newFeatures.chores.title'),
                desc: t('landing.newFeatures.chores.desc'),
                color: '#06B6D4',
                image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=600&h=400&fit=crop&auto=format',
              },
              {
                key: 'tasks',
                icon: <CheckCircleIcon sx={{ fontSize: 48, color: '#10B981' }} />,
                title: t('landing.newFeatures.tasks.title'),
                desc: t('landing.newFeatures.tasks.desc'),
                color: '#10B981',
                image: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=600&h=400&fit=crop&auto=format',
              },
              {
                key: 'grocery',
                icon: <ShoppingCartIcon sx={{ fontSize: 48, color: '#8B5CF6' }} />,
                title: t('landing.newFeatures.grocery.title'),
                desc: t('landing.newFeatures.grocery.desc'),
                color: '#8B5CF6',
                image: 'https://images.unsplash.com/photo-1556910096-6f5e72ad68c3?w=600&h=400&fit=crop&auto=format',
              },
            ].map((feature) => (
              <Grid item xs={12} md={4} key={feature.key}>
                <Card
                  sx={{
                    height: '100%',
                    borderRadius: 3,
                    overflow: 'hidden',
                    border: `2px solid ${alpha(feature.color, 0.3)}`,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-8px)',
                      boxShadow: `0 20px 40px ${alpha(feature.color, 0.2)}`,
                      borderColor: feature.color,
                    },
                  }}
                >
                  <Box
                    sx={{
                      height: 200,
                      backgroundImage: `url(${feature.image})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      position: 'relative',
                      '&::after': {
                        content: '""',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: `linear-gradient(to top, ${alpha(feature.color, 0.8)}, ${alpha(feature.color, 0.2)})`,
                      },
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Box sx={{ position: 'relative', zIndex: 1, color: 'white' }}>
                      {feature.icon}
                    </Box>
                  </Box>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="h5" sx={{ fontWeight: 700, mb: 1.5 }}>
                      {feature.title}
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                      {feature.desc}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* How It Works - 3 Steps */}
        <Box sx={{ mb: 10 }}>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '1.75rem', md: '3rem' },
              fontWeight: 700,
              textAlign: 'center',
              mb: 2,
            }}
          >
            {language === 'zh' ? '只需' : 'Get Organized in'}{' '}
            <Box component="span" sx={{ color: '#06B6D4' }}>
              {language === 'zh' ? '3个简单步骤' : '3 Simple Steps'}
            </Box>
            {language === 'zh' ? '即可整理有序' : ''}
          </Typography>

          <Typography
            variant="h6"
            sx={{
              textAlign: 'center',
              mb: 6,
              color: 'text.secondary',
            }}
          >
            {language === 'zh' ? '2分钟内从混乱变为平静' : 'From chaos to calm in under 2 minutes'}
          </Typography>

          <Grid container spacing={4}>
            {[
              {
                step: 1,
                title: language === 'zh' ? '添加您的孩子' : 'Add Your Children',
                desc: language === 'zh' ? '几秒钟内创建彩色编码档案' : 'Create color-coded profiles in seconds',
                color: '#06B6D4',
              },
              {
                step: 2,
                title: language === 'zh' ? '安排活动' : 'Schedule Activities',
                desc: language === 'zh' ? '使用模板或创建自定义事件' : 'Use templates or create custom events',
                color: '#10B981',
              },
              {
                step: 3,
                title: language === 'zh' ? '保持协调' : 'Stay Coordinated',
                desc: language === 'zh' ? '与共育伙伴分享，获取智能提醒' : 'Share with co-parents, get smart reminders',
                color: '#8B5CF6',
              },
            ].map((item) => (
              <Grid item xs={12} md={4} key={item.step}>
                <Card
                  sx={{
                    p: 4,
                    textAlign: 'center',
                    height: '100%',
                    borderRadius: 3,
                    border: `2px solid ${alpha(item.color, 0.3)}`,
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-8px)',
                      boxShadow: `0 20px 40px ${alpha(item.color, 0.2)}`,
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 80,
                      height: 80,
                      borderRadius: '50%',
                      background: `linear-gradient(135deg, ${item.color} 0%, ${alpha(item.color, 0.7)} 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 3,
                      boxShadow: `0 10px 30px ${alpha(item.color, 0.3)}`,
                    }}
                  >
                    <Typography variant="h3" sx={{ color: 'white', fontWeight: 700 }}>
                      {item.step}
                    </Typography>
                  </Box>
                  <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
                    {item.title}
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    {item.desc}
                  </Typography>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Pricing Comparison Table */}
        <Box sx={{ mb: 10 }}>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '1.75rem', md: '3rem' },
              fontWeight: 700,
              textAlign: 'center',
              mb: 2,
            }}
          >
            {language === 'zh' ? '简单透明的定价' : 'Simple, Transparent Pricing'}
          </Typography>

          <Typography
            variant="h6"
            sx={{
              textAlign: 'center',
              mb: 6,
              color: 'text.secondary',
            }}
          >
            {language === 'zh' ? '免费开始，需要时升级' : 'Start free, upgrade when you need more'}
          </Typography>

          <Grid container spacing={4} justifyContent="center" sx={{ pt: 3 }}>
            {pricingTiers.map((tier) => (
              <Grid item xs={12} sm={6} md={5} key={tier.name}>
                <Card
                  sx={{
                    p: 4,
                    height: '100%',
                    borderRadius: 3,
                    position: 'relative',
                    border: tier.highlight
                      ? '3px solid #06B6D4'
                      : `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
                    transform: tier.highlight ? 'scale(1.05)' : 'none',
                    boxShadow: tier.highlight
                      ? '0 20px 40px rgba(6, 182, 212, 0.2)'
                      : 'none',
                    overflow: 'visible',
                  }}
                >
                  {tier.highlight && (
                    <Chip
                      icon={<TrophyIcon />}
                      label={language === 'zh' ? '最受欢迎' : 'Most Popular'}
                      sx={{
                        position: 'absolute',
                        top: -14,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        bgcolor: '#06B6D4',
                        color: 'white',
                        fontWeight: 600,
                        height: 28,
                        '& .MuiChip-icon': {
                          fontSize: 16,
                        },
                      }}
                    />
                  )}

                  <Box sx={{ textAlign: 'center', mb: 3 }}>
                    <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
                      {tier.name}
                    </Typography>
                    <Typography
                      variant="h3"
                      sx={{
                        fontWeight: 800,
                        color: tier.highlight ? '#06B6D4' : 'text.primary',
                      }}
                    >
                      {tier.price}
                      <Typography component="span" variant="body1" color="text.secondary">
                        {tier.period}
                      </Typography>
                    </Typography>
                  </Box>

                  <Divider sx={{ mb: 3 }} />

                  <List dense>
                    {tier.features.map((feature, index) => (
                      <ListItem key={index} sx={{ px: 0 }}>
                        <ListItemIcon sx={{ minWidth: 32 }}>
                          <CheckIcon sx={{ color: '#10B981', fontSize: 20 }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={feature}
                          primaryTypographyProps={{ variant: 'body2' }}
                        />
                      </ListItem>
                    ))}
                    {tier.limitations.map((limitation, index) => (
                      <ListItem key={`limit-${index}`} sx={{ px: 0, opacity: 0.5 }}>
                        <ListItemIcon sx={{ minWidth: 32 }}>
                          <CloseIcon sx={{ color: '#EF4444', fontSize: 20 }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={limitation}
                          primaryTypographyProps={{ variant: 'body2' }}
                        />
                      </ListItem>
                    ))}
                  </List>

                  <Button
                    fullWidth
                    variant={tier.highlight ? 'contained' : 'outlined'}
                    size="large"
                    onClick={handleGetStarted}
                    sx={{
                      mt: 3,
                      py: 1.5,
                      fontWeight: 600,
                      borderRadius: 2,
                      ...(tier.highlight && {
                        background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                      }),
                    }}
                  >
                    {tier.cta}
                  </Button>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Testimonials */}
        <Box sx={{ mb: 10 }}>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '1.75rem', md: '3rem' },
              fontWeight: 700,
              textAlign: 'center',
              mb: 6,
            }}
          >
            {language === 'zh' ? '深受' : 'Loved by'}{' '}
            <Box component="span" sx={{ color: '#F59E0B' }}>
              {language === 'zh' ? '真实家长' : 'Real Parents'}
            </Box>
            {language === 'zh' ? '喜爱' : ''}
          </Typography>

          <Grid container spacing={4}>
            {testimonials.map((testimonial, index) => (
              <Grid item xs={12} md={4} key={index}>
                <Card
                  sx={{
                    p: 4,
                    height: '100%',
                    borderRadius: 3,
                    border: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Avatar src={testimonial.avatar} sx={{ width: 56, height: 56, mr: 2 }} />
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        {testimonial.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {testimonial.role}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', mb: 2 }}>
                    {Array.from({ length: testimonial.rating }).map((_, i) => (
                      <StarIcon key={i} sx={{ color: '#F59E0B', fontSize: 20 }} />
                    ))}
                  </Box>

                  <Typography variant="body1" sx={{ fontStyle: 'italic', lineHeight: 1.6 }}>
                    "{testimonial.quote}"
                  </Typography>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>

        {/* Final CTA */}
        <Paper
          elevation={0}
          sx={{
            textAlign: 'center',
            py: { xs: 6, md: 8 },
            px: 4,
            background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)',
            borderRadius: 4,
            mb: 8,
          }}
        >
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '1.75rem', md: '3rem' },
              fontWeight: 700,
              mb: 2,
            }}
          >
            {language === 'zh' ? '准备结束混乱了吗？' : 'Ready to End the Chaos?'}
          </Typography>

          <Typography
            variant="h6"
            sx={{
              mb: 4,
              color: 'text.secondary',
              maxWidth: '600px',
              mx: 'auto',
            }}
          >
            {language === 'zh'
              ? '加入数千个已将日程安排压力转化为井然有序的家庭。'
              : "Join thousands of families who've transformed their scheduling stress into organized harmony."}
          </Typography>

          <Button
            variant="contained"
            size="large"
            onClick={handleGetStarted}
            sx={{
              px: 6,
              py: 2,
              fontSize: '1.2rem',
              fontWeight: 600,
              borderRadius: 2,
              background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: '0 10px 20px rgba(6, 182, 212, 0.3)',
              },
              transition: 'all 0.3s ease',
            }}
          >
            {language === 'zh' ? '创建免费账户' : 'Start Your Free Account'}
          </Button>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            {language === 'zh' ? '设置只需不到2分钟。无需信用卡。' : 'Setup takes less than 2 minutes. No credit card required.'}
          </Typography>
        </Paper>

        {/* Footer */}
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {t('landing.footer.tagline')}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {t('landing.footer.version')}
          </Typography>

          <Stack direction="row" spacing={3} justifyContent="center" sx={{ mt: 2 }}>
            <Button component={RouterLink} to="/about" size="small" color="inherit">
              {t('landing.footer.about')}
            </Button>
            <Button href="mailto:support@kivity.app" size="small" color="inherit">
              {t('landing.footer.contact')}
            </Button>
            <Button component={RouterLink} to="/privacy" size="small" color="inherit">
              {t('landing.footer.privacy')}
            </Button>
          </Stack>
        </Box>
      </Container>

      {/* Interactive Demo Dialog */}
      <Dialog
        open={demoOpen}
        onClose={() => setDemoOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 },
        }}
      >
        <Box sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              {language === 'zh' ? '互动演示' : 'Interactive Demo'}
            </Typography>
            <IconButton onClick={() => setDemoOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>

          <Typography variant="body1" sx={{ mb: 3, color: 'text.secondary' }}>
            {language === 'zh'
              ? '看看使用Kivity管理家庭日程有多简单：'
              : "See how easy it is to manage your family's schedule with Kivity:"}
          </Typography>

          {/* Demo Calendar Preview */}
          <Paper
            elevation={0}
            sx={{
              p: 3,
              mb: 3,
              borderRadius: 2,
              bgcolor: alpha('#06B6D4', 0.05),
              border: `1px solid ${alpha('#06B6D4', 0.2)}`,
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              {language === 'zh' ? '本周活动' : "This Week's Activities"}
            </Typography>
            <Grid container spacing={2}>
              {demoActivities.map((activity, index) => (
                <Grid item xs={12} sm={6} key={index}>
                  <Paper
                    elevation={0}
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      borderLeft: `4px solid ${activity.color}`,
                      bgcolor: alpha(activity.color, 0.1),
                    }}
                  >
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {activity.activity}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {activity.child} • {activity.time}
                    </Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Paper>

          <Box sx={{ textAlign: 'center' }}>
            <Button
              variant="contained"
              size="large"
              onClick={() => {
                setDemoOpen(false);
                handleGetStarted();
              }}
              sx={{
                px: 4,
                py: 1.5,
                fontWeight: 600,
                borderRadius: 2,
                background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
              }}
            >
              {language === 'zh' ? '立即创建账户' : 'Create Your Account Now'}
            </Button>
            <Typography variant="caption" display="block" sx={{ mt: 1, color: 'text.secondary' }}>
              {language === 'zh' ? '2分钟内即可开始' : 'Get started in under 2 minutes'}
            </Typography>
          </Box>
        </Box>
      </Dialog>
    </Box>
  );
};

export default LandingPage;
