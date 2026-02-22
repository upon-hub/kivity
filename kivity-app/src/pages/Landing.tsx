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
  IconButton,
  Divider,
} from '@mui/material';
import {
  PlayCircle as PlayIcon,
  Security as SecurityIcon,
  EmojiEvents as TrophyIcon,
  CheckCircle as CheckCircleIcon,
  Assignment as AssignmentIcon,
  ArrowForward as ArrowForwardIcon,
  Star as StarIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../components/Logo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import LandingHeroImg from '../assets/images/landing_hero.png';
import FeatureMealImg from '../assets/images/feature_meal.png';
import FeatureChatImg from '../assets/images/feature_chat.png';
import FeatureChoresImg from '../assets/images/feature_chores.png';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  // const isMobile = useMediaQuery(theme.breakpoints.down('md')); // Unused
  const isDarkMode = theme.palette.mode === 'dark';
  const { t, language } = useLanguage();

  const [heroVisible, setHeroVisible] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Scroll listener for sticky header effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    setHeroVisible(true);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleGetStarted = () => navigate('/register');

  // --- Content Data ---

  const stats = [
    { number: '2.5k+', label: language === 'zh' ? '活跃家庭' : 'Active Families' },
    { number: '15k+', label: language === 'zh' ? '已安排活动' : 'Activities Planned' },
    { number: '98%', label: language === 'zh' ? '用户满意' : 'Satisfaction Rate' },
  ];

  const features = [
    {
      image: FeatureMealImg,
      title: language === 'zh' ? '智能膳食计划' : 'Smart Meal Planning',
      desc: language === 'zh' ? '自动生成购物清单，提供丰富的食谱灵感，每周膳食一目了然，再也不用每天烦恼“吃什么”。' : 'Auto-generated grocery lists, recipe inspiration, and weekly visual meal views. Never wonder "what\'s for dinner?" again.',
      color: '#06B6D4', // Cyan
    },
    {
      image: FeatureChatImg,
      icon: <CheckCircleIcon fontSize="large" />,
      title: language === 'zh' ? '专注的家谱通讯' : 'Focused Co-parent Chat',
      desc: language === 'zh' ? '在一个安全、专属的地方保持同步。讨论日程表、分享生活点滴，告别混乱的群聊和遗漏的信息。' : 'Keep family logistics conversations in one secure, dedicated place. Discuss schedules and share updates without the noise of group texts.',
      color: '#8B5CF6', // Violet
    },
    {
      image: FeatureChoresImg,
      icon: <AssignmentIcon fontSize="large" />,
      title: language === 'zh' ? '游戏化家务追踪' : 'Gamified Chore Tracking',
      desc: language === 'zh' ? '赋予孩子责任感。通过清晰的任务清单、积分和徽章奖励，让孩子通过游戏化方式主动完成家务。' : 'Empower your kids with responsibility. Track daily chores, award points, and celebrate achievements with engaging gamification.',
      color: '#F59E0B', // Amber
    },
  ];

  return (
    <Box sx={{
      minHeight: '100vh',
      maxWidth: '100vw',
      bgcolor: isDarkMode ? '#0f172a' : '#f8fafc',
      overflowX: 'hidden',
      position: 'relative'
    }}>
      {/* Background Decorators */}
      <Box sx={{
        position: 'absolute',
        top: -100,
        right: -100,
        width: 600,
        height: 600,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, rgba(139,92,246,0.05) 50%, transparent 100%)',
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
        background: 'radial-gradient(circle, rgba(236,72,153,0.1) 0%, rgba(249,115,22,0.05) 50%, transparent 100%)',
        filter: 'blur(80px)',
        zIndex: 0,
      }} />

      {/* --- Navigation --- */}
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

            <Stack direction="row" spacing={2} alignItems="center">
              <Button
                component={RouterLink}
                to="/login"
                variant="text"
                sx={{
                  color: isDarkMode ? 'white' : 'text.primary',
                  fontWeight: 600,
                  display: { xs: 'none', sm: 'block' }
                }}
              >
                {t('landing.header.login')}
              </Button>
              <Button
                component={RouterLink}
                to="/register"
                variant="contained"
                sx={{
                  background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                  color: 'white',
                  borderRadius: '50px',
                  px: 3,
                  py: 1,
                  fontWeight: 600,
                  boxShadow: '0 4px 14px 0 rgba(6, 182, 212, 0.4)',
                  transition: 'all 0.2s',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(139, 92, 246, 0.5)',
                  },
                  display: { xs: 'none', sm: 'flex' }
                }}
              >
                {t('landing.header.signup')}
              </Button>
              <LanguageSwitcher />
            </Stack>
          </Stack>
        </Container>
      </Box>

      {/* --- Hero Section --- */}
      <Container maxWidth="xl" sx={{ pt: { xs: 16, md: 24 }, pb: 12, position: 'relative', zIndex: 1 }}>
        <Grid container spacing={8} alignItems="center">
          <Grid item xs={12} md={6}>
            <Fade in={heroVisible} timeout={800}>
              <Box>
                <Chip
                  label={language === 'zh' ? '✨ #1 家庭管理应用' : '✨ #1 Family Management App'}
                  sx={{
                    mb: 3,
                    bgcolor: alpha('#06B6D4', 0.1),
                    color: '#0891B2',
                    fontWeight: 700,
                    borderRadius: '8px',
                    px: 1
                  }}
                />

                <Typography variant="h1" sx={{
                  fontSize: { xs: '2.5rem', md: '4.5rem' },
                  fontWeight: 800,
                  lineHeight: { xs: 1.2, md: 1.1 },
                  mb: 3,
                  background: isDarkMode
                    ? 'linear-gradient(to right, #fff 0%, #cbd5e1 100%)'
                    : 'linear-gradient(to right, #0f172a 0%, #334155 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}>
                  {language === 'zh' ? '让家庭生活' : 'Bring Harmony to'} <br />
                  <Box component="span" sx={{
                    background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}>
                    {language === 'zh' ? '井井有条' : 'Family Life'}
                  </Box>
                </Typography>

                <Typography variant="h5" sx={{
                  color: 'text.secondary',
                  mb: 5,
                  lineHeight: 1.6,
                  maxWidth: '500px',
                  fontSize: { xs: '1.1rem', md: '1.25rem' }
                }}>
                  {language === 'zh'
                    ? '告别混乱的日程表。Kivity 帮助现代家庭在一个简单、美观的应用中同步活动、家务和膳食。'
                    : 'Stop the chaos. Kivity helps modern families sync activities, chores, and meals in one beautiful, private app.'}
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
                      background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                      boxShadow: '0 10px 25px -5px rgba(6, 182, 212, 0.5)',
                      transition: 'all 0.3s',
                      textTransform: 'none',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: '0 20px 30px -10px rgba(139, 92, 246, 0.6)',
                      }
                    }}
                  >
                    {language === 'zh' ? '免费开始' : 'Get Started Free'}
                  </Button>

                  <Button
                    variant="outlined"
                    size="large"
                    startIcon={<PlayIcon />}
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
                        background: isDarkMode ? alpha('#ffffff', 0.1) : alpha('#000', 0.05)
                      }
                    }}
                  >
                    {language === 'zh' ? '观看演示' : 'Watch Demo'}
                  </Button>
                </Stack>

                {/* Social Proof Mini */}
                <Stack direction="row" alignItems="center" spacing={2} sx={{ mt: 6 }}>
                  <Stack direction="row" spacing={-1}>
                    {[1, 2, 3, 4].map((i) => (
                      <Avatar key={i} sx={{ width: 32, height: 32, border: '2px solid white' }} src={`https://i.pravatar.cc/100?img=${i + 10}`} />
                    ))}
                  </Stack>
                  <Box>
                    <Stack direction="row" spacing={0.5}>
                      {[1, 2, 3, 4, 5].map(i => <StarIcon key={i} sx={{ color: '#F59E0B', fontSize: 16 }} />)}
                    </Stack>
                    <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                      {language === 'zh' ? '受到2500+家庭的信赖' : 'Trusted by 2,500+ families'}
                    </Typography>
                  </Box>
                </Stack>
              </Box>
            </Fade>
          </Grid>

          {/* Hero Visual / Dashboard Mockup */}
          <Grid item xs={12} md={6}>
            <Slide direction="left" in={heroVisible} timeout={1000}>
              <Box sx={{
                position: 'relative',
                perspective: '1000px',
              }}>
                {/* Floating Elements */}
                <Box sx={{
                  position: 'absolute',
                  top: -40,
                  right: 40,
                  zIndex: 2,
                  animation: 'float 6s infinite ease-in-out',
                  animationDelay: '1s'
                }}>
                  <Paper elevation={4} sx={{ p: 2, borderRadius: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: '#06B6D4' }}>📅</Avatar>
                    <Box>
                      <Typography variant="subtitle2" fontWeight="bold">Soccer Practice</Typography>
                      <Typography variant="caption" color="text.secondary">Today, 4:00 PM</Typography>
                    </Box>
                  </Paper>
                </Box>

                <Box sx={{
                  position: 'absolute',
                  bottom: 40,
                  left: -20,
                  zIndex: 2,
                  animation: 'float 7s infinite ease-in-out',
                }}>
                  <Paper elevation={4} sx={{ p: 2, borderRadius: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: '#10B981' }}>🛒</Avatar>
                    <Box>
                      <Typography variant="subtitle2" fontWeight="bold">Grocery Run</Typography>
                      <Typography variant="caption" color="text.secondary">Milk, Eggs, Bananas...</Typography>
                    </Box>
                  </Paper>
                </Box>

                {/* Main Card */}
                <Box
                  component="img"
                  src={LandingHeroImg}
                  sx={{
                    width: '100%',
                    borderRadius: '24px',
                    boxShadow: '0 50px 100px -20px rgba(50,50,93,0.25), 0 30px 60px -30px rgba(0,0,0,0.3)',
                    transform: 'rotateY(-10deg) rotateX(5deg)',
                    transition: 'transform 0.5s',
                    '&:hover': {
                      transform: 'rotateY(0deg) rotateX(0deg)',
                    }
                  }}
                  alt="App Dashboard Mockup"
                />
              </Box>
            </Slide>
          </Grid>
        </Grid>
      </Container>


      {/* --- Features Grid --- */}
      <Box sx={{ py: 12, bgcolor: isDarkMode ? '#1e293b' : 'white' }}>
        <Container maxWidth="lg">
          <Box textAlign="center" mb={10}>
            <Typography variant="overline" color="primary" fontWeight={700} letterSpacing={1.2}>
              {language === 'zh' ? '功能概览' : 'POWERFUL FEATURES'}
            </Typography>
            <Typography variant="h2" sx={{
              fontWeight: 800,
              mt: 1,
              mb: 3,
              fontSize: { xs: '2rem', md: '3rem' }
            }}>
              {language === 'zh' ? '家庭所需的一切' : 'Everything your family needs'}
            </Typography>
          </Box>

          <Grid container spacing={4}>
            {features.map((feature, idx) => (
              <Grid item xs={12} md={4} key={idx}>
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
                    }
                  }}
                >
                  {feature.image ? (
                    <Box
                      sx={{
                        height: 250,
                        width: '100%',
                        borderRadius: 4,
                        backgroundImage: `url(${feature.image})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        boxShadow: `0 10px 30px -10px ${alpha(feature.color, 0.5)}`
                      }}
                    />
                  ) : (
                    <Box sx={{ p: 4, pb: 0, textAlign: 'center' }}>
                      <Avatar sx={{
                        width: 64,
                        height: 64,
                        bgcolor: feature.color,
                        color: 'white',
                        mx: 'auto',
                        boxShadow: `0 10px 20px -5px ${feature.color}`
                      }}>
                        {feature.icon}
                      </Avatar>
                    </Box>
                  )}
                  <CardContent sx={{ textAlign: 'center', p: 4, pt: feature.image ? 4 : 2 }}>
                    <Typography variant="h5" fontWeight={700} gutterBottom>
                      {feature.title}
                    </Typography>
                    <Typography color="text.secondary">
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
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
            }}
          >
            {/* Decorator */}
            <Box sx={{
              position: 'absolute',
              top: 0,
              right: 0,
              width: '100%',
              height: '100%',
              backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(6,182,212,0.2) 0%, transparent 50%)',
            }} />

            <Grid container spacing={4} justifyContent="center" sx={{ position: 'relative', zIndex: 1 }}>
              {stats.map((stat, i) => (
                <Grid item xs={12} md={4} key={i}>
                  <Box textAlign="center">
                    <Typography variant="h2" fontWeight={800} sx={{ color: '#06B6D4', mb: 1 }}>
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

      {/* --- Footer CTA --- */}
      <Box sx={{ py: 14, textAlign: 'center', position: 'relative' }}>
        <Container maxWidth="md">
          <Typography variant="h2" sx={{ fontWeight: 800, mb: 3 }}>
            {language === 'zh' ? '准备好给家庭带来平静了吗？' : 'Ready to Bring Peace to Your Home?'}
          </Typography>
          <Typography variant="h5" color="text.secondary" sx={{ mb: 6, lineHeight: 1.6 }}>
            {language === 'zh'
              ? '今天就加入成千上万体验到更轻松、更有条理育儿方式的家庭。从共享日历到智能家务追踪，我们拥有美妙管理家庭生活所需的一切。'
              : 'Join thousands of families experiencing a lighter, more organized approach to parenting today. From shared calendars to smart chore tracking, we have everything you need to manage your family life beautifully.'}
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
                background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                color: 'white',
                boxShadow: '0 10px 25px -5px rgba(6, 182, 212, 0.5)',
                '&:hover': {
                  transform: 'scale(1.05)',
                  boxShadow: '0 20px 30px -10px rgba(139, 92, 246, 0.6)',
                },
                transition: 'all 0.3s'
              }}
            >
              {language === 'zh' ? '立即开始' : 'Start Now - It\'s Free'}
            </Button>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {language === 'zh' ? '不需要信用卡 • 随时取消' : 'No credit card required • Cancel anytime'}
            </Typography>
          </Stack>
        </Container>
      </Box>

      {/* --- Global CSS for Animations --- */}
      <style>{`
        @keyframes float {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
          100% { transform: translateY(0px); }
        }
      `}</style>
    </Box>
  );
};

export default LandingPage;
