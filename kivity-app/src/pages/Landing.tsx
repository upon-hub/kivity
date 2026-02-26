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
  AvatarGroup,
} from '@mui/material';
import {
  PlayCircle as PlayIcon,
  Security as SecurityIcon,
  CheckCircle as CheckCircleIcon,
  ArrowForward as ArrowForwardIcon,
  Star as StarIcon,
  Event as EventIcon,
  Groups as GroupsIcon,
  Favorite as FavoriteIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../components/Logo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import Footer from '../components/Footer';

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
    { number: '100%', label: language === 'zh' ? '专为社区设计' : 'Community Focused' },
    { number: '🏡', label: language === 'zh' ? '邻里友好' : 'Neighborhood Friendly' },
    { number: '🤝', label: language === 'zh' ? '互助育儿' : 'Shared Co-parenting' },
  ];

  const features = [
    {
      icon: <EventIcon sx={{ fontSize: 50 }} />,
      title: language === 'zh' ? '轻松协调邻里活动' : 'Coordinate Local Activities',
      desc: language === 'zh' ? '轻松邀请其他家庭加入游乐约会、拼车和社区活动，告别混乱的群聊。' : 'Easily invite other families to playdates, carpools, and community events, saying goodbye to chaotic group chats.',
      color: '#3B82F6', // Soft Blue
    },
    {
      icon: <GroupsIcon sx={{ fontSize: 50 }} />,
      title: language === 'zh' ? '更亲密的社区联系' : 'Closer Community Ties',
      desc: language === 'zh' ? '与其他父母互帮互助，分担接送孩子的日常任务，建立可靠的邻里互助网络。' : 'Help each other out and share the load of picking up and dropping off kids with other parents in your local area.',
      color: '#10B981', // Soft Emerald
    },
    {
      icon: <FavoriteIcon sx={{ fontSize: 50 }} />,
      title: language === 'zh' ? '属于家庭的安全空间' : 'A Safe Space for Families',
      desc: language === 'zh' ? '私密且友好的平台，致力于支持您的家庭并保护您孩子的数据和隐私。' : 'A private, friendly platform dedicated to supporting your family and protecting your children\'s data and privacy.',
      color: '#F59E0B', // Soft Amber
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
        background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, rgba(245,158,11,0.05) 50%, transparent 100%)',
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
                  bgcolor: alpha('#3B82F6', 0.1),
                  color: isDarkMode ? '#60A5FA' : '#3B82F6',
                  border: `1px solid ${alpha('#3B82F6', 0.3)}`,
                  fontWeight: 600,
                  borderRadius: '12px',
                  display: { xs: 'none', sm: 'block' },
                  boxShadow: 'none',
                  textTransform: 'none',
                  '&:hover': {
                    bgcolor: alpha('#3B82F6', 0.2),
                    boxShadow: `0 4px 12px ${alpha('#3B82F6', 0.3)}`,
                  }
                }}
              >
                {language === 'zh' ? '注册' : 'Sign Up'}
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
                  label={language === 'zh' ? '✨ 属于您社区的育儿助手' : '✨ Your Neighborhood Parenting Assistant'}
                  sx={{
                    mb: 3,
                    bgcolor: alpha('#3B82F6', 0.1),
                    color: '#3B82F6',
                    fontWeight: 700,
                    borderRadius: '8px',
                    px: 1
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
                  {language === 'zh' ? '邻里活动，' : 'Neighborhood Activities,'} <br />
                  <Box component="span" sx={{
                    background: 'linear-gradient(135deg, #3B82F6 0%, #10B981 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}>
                    {language === 'zh' ? '轻松共享' : 'Shared & Simplified'}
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
                    ? '作为一个初创工具，Kivity 正在帮助父母们互相联系。分享拼车职责，协调社区游乐约会，或者只是获得所需的育儿互助——一切都在一个友好的私密空间中进行。'
                    : 'As a new, friendly startup, Kivity helps parents connect. Share carpool duties, coordinate local playdates, or just get the parenting support you need—all in one welcoming, private space.'}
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
                      {language === 'zh' ? '汇聚本地社区的友好育儿平台' : 'A welcoming platform bringing local communities together'}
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
                    <Avatar sx={{ bgcolor: '#3B82F6' }}><EventIcon fontSize="small" /></Avatar>
                    <Box>
                      <Typography variant="subtitle2" fontWeight="bold">Soccer Practice Pool</Typography>
                      <Typography variant="caption" color="text.secondary">Today, 4:00 PM</Typography>
                    </Box>
                  </Paper>
                </Box>

                <Box sx={{
                  position: 'absolute',
                  bottom: 70,
                  left: -20,
                  zIndex: 2,
                  animation: 'float 7s infinite ease-in-out',
                }}>
                  <Paper elevation={4} sx={{ p: 2, borderRadius: 4, display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ bgcolor: '#10B981' }}><GroupsIcon fontSize="small" /></Avatar>
                    <Box>
                      <Typography variant="subtitle2" fontWeight="bold">Neighborhood Playdate</Typography>
                      <Typography variant="caption" color="text.secondary">Saturday, 10:00 AM</Typography>
                    </Box>
                  </Paper>
                </Box>

                {/* Main Card Custom UI Mockup Instead of Image */}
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
                    '&:hover': {
                      transform: 'rotateY(0deg) rotateX(0deg)',
                    }
                  }}
                >
                  {/* Mock Header */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="h6" fontWeight="bold">My Kids' Schedule</Typography>
                    <AvatarGroup max={3} sx={{ '& .MuiAvatar-root': { width: 32, height: 32, fontSize: '0.8rem' } }}>
                      <Avatar sx={{ bgcolor: '#3B82F6' }}>A</Avatar>
                      <Avatar sx={{ bgcolor: '#10B981' }}>B</Avatar>
                      <Avatar sx={{ bgcolor: '#F59E0B' }}>C</Avatar>
                    </AvatarGroup>
                  </Box>

                  {/* Mock Activity List */}
                  {[
                    { title: "Oliver's Piano Lesson", time: "3:30 PM", color: "#3B82F6", sub: "Carpool with Sarah's Mom" },
                    { title: "Emma's Gymnastics", time: "5:00 PM", color: "#F59E0B", sub: "Drop-off only" },
                    { title: "Community BBQ", time: "Tomorrow", color: "#10B981", sub: "Bringing salad" }
                  ].map((act, i) => (
                    <Box key={i} sx={{
                      p: 2,
                      borderRadius: 3,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      bgcolor: isDarkMode ? alpha(act.color, 0.1) : alpha(act.color, 0.05),
                      borderLeft: `4px solid ${act.color}`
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
                  <Box sx={{ p: 4, pb: 0, textAlign: 'center' }}>
                    <Avatar sx={{
                      width: 80,
                      height: 80,
                      bgcolor: isDarkMode ? alpha(feature.color, 0.2) : alpha(feature.color, 0.1),
                      color: feature.color,
                      mx: 'auto',
                      boxShadow: `0 10px 20px -5px ${alpha(feature.color, 0.3)}`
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
              backgroundImage: 'radial-gradient(circle at 100% 0%, rgba(59,130,246,0.2) 0%, transparent 50%)',
            }} />

            <Grid container spacing={4} justifyContent="center" sx={{ position: 'relative', zIndex: 1 }}>
              {stats.map((stat, i) => (
                <Grid item xs={12} md={4} key={i}>
                  <Box textAlign="center">
                    <Typography variant="h2" fontWeight={800} sx={{ color: '#3B82F6', mb: 1 }}>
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
            {language === 'zh' ? '准备好连接您的社区了吗？' : 'Ready to Connect with Your Neighborhood?'}
          </Typography>
          <Typography variant="h5" color="text.secondary" sx={{ mb: 6, lineHeight: 1.6 }}>
            {language === 'zh'
              ? '免费加入以协调活动、组织拼车，并在一个友好的、以隐私为首的空间中建立更强大的本地互助网络。'
              : 'Join for free to coordinate activities, organize carpools, and build a stronger local support network in a friendly, privacy-first space.'}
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
                transition: 'all 0.3s'
              }}
            >
              {language === 'zh' ? '免费开始' : 'Start Getting Connected'}
            </Button>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {language === 'zh' ? '不需要信用卡 • 随时取消' : 'No credit card required • Cancel anytime'}
            </Typography>
          </Stack>
        </Container>
      </Box>

      <Footer />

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
