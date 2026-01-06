import React, { useEffect, useState } from 'react';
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
} from '@mui/material';
import {
  Business as BusinessIcon,
  Psychology as PsychologyIcon,
  AutoAwesome as AutoAwesomeIcon,
  Analytics as AnalyticsIcon,
  TrendingUp as TrendingUpIcon,
  Lightbulb as LightbulbIcon,
  CheckCircle as CheckCircleIcon,
  ArrowForward as ArrowForwardIcon,
  Star as StarIcon,
  Work as WorkIcon,
  Code as CodeIcon,
  CloudQueue as CloudQueueIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import Logo from '../components/Logo';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';

// Professional AI/Business stock images
const heroImage = 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&h=800&fit=crop&auto=format';
const aiConsultingImage = 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&h=400&fit=crop&auto=format';
const dataAnalyticsImage = 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&h=400&fit=crop&auto=format';
const smartSolutionsImage = 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=600&h=400&fit=crop&auto=format';
const businessStrategyImage = 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&h=400&fit=crop&auto=format';

// Case Studies
interface CaseStudy {
  id: string;
  industry: string;
  challenge: string;
  solution: string;
  result: string;
  image: string;
}

const caseStudies: CaseStudy[] = [
  {
    id: 'retail',
    industry: 'Retail & E-commerce',
    challenge: 'Inventory optimization and demand forecasting challenges',
    solution: 'AI-powered predictive analytics and automated inventory management',
    result: 'Reduced inventory costs by 35% and improved stock turnover by 42%',
    image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&h=400&fit=crop&auto=format'
  },
  {
    id: 'healthcare',
    industry: 'Healthcare & Medical',
    challenge: 'Patient scheduling inefficiencies and resource allocation',
    solution: 'Smart scheduling algorithms with AI-driven resource optimization',
    result: 'Improved patient satisfaction by 28% and reduced wait times by 45%',
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1f?w=600&h=400&fit=crop&auto=format'
  },
  {
    id: 'manufacturing',
    industry: 'Manufacturing & Supply Chain',
    challenge: 'Production line bottlenecks and quality control issues',
    solution: 'IoT integration with AI-powered predictive maintenance and quality assurance',
    result: 'Increased production efficiency by 38% and reduced defects by 52%',
    image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=600&h=400&fit=crop&auto=format'
  },
  {
    id: 'finance',
    industry: 'Financial Services',
    challenge: 'Fraud detection and risk assessment complexity',
    solution: 'Machine learning models for real-time fraud detection and automated risk analysis',
    result: 'Detected 94% more fraudulent transactions and reduced false positives by 67%',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&h=400&fit=crop&auto=format'
  },
  {
    id: 'education',
    industry: 'Education & Training',
    challenge: 'Personalized learning paths and student engagement',
    solution: 'Adaptive learning platforms with AI-driven content recommendations',
    result: 'Improved student performance by 31% and increased engagement by 48%',
    image: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=600&h=400&fit=crop&auto=format'
  },
  {
    id: 'logistics',
    industry: 'Logistics & Transportation',
    challenge: 'Route optimization and delivery time management',
    solution: 'AI-powered route planning with real-time traffic and weather integration',
    result: 'Reduced delivery times by 25% and fuel costs by 18%',
    image: 'https://images.unsplash.com/photo-1566576912321-58a32c8e7522?w=600&h=400&fit=crop&auto=format'
  }
];

// Service offerings
interface Service {
  key: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  image: string;
}

const services: Service[] = [
  {
    key: 'ai-consulting',
    icon: <PsychologyIcon sx={{ fontSize: 48, color: '#06B6D4' }} />,
    title: 'AI Strategy Consulting',
    description: 'Transform your business with cutting-edge AI solutions tailored to your industry needs',
    image: aiConsultingImage
  },
  {
    key: 'data-analytics',
    icon: <AnalyticsIcon sx={{ fontSize: 48, color: '#8B5CF6' }} />,
    title: 'Data Analytics & Insights',
    description: 'Unlock hidden patterns in your data with advanced analytics and predictive modeling',
    image: dataAnalyticsImage
  },
  {
    key: 'smart-solutions',
    icon: <AutoAwesomeIcon sx={{ fontSize: 48, color: '#10B981' }} />,
    title: 'Smart Automation Solutions',
    description: 'Streamline operations with intelligent automation and process optimization',
    image: smartSolutionsImage
  },
  {
    key: 'business-strategy',
    icon: <TrendingUpIcon sx={{ fontSize: 48, color: '#F59E0B' }} />,
    title: 'Digital Transformation',
    description: 'Navigate your digital journey with expert guidance and proven methodologies',
    image: businessStrategyImage
  }
];

const ModernLanding: React.FC = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isDarkMode = theme.palette.mode === 'dark';
  const { t } = useLanguage();
  const [heroAnimation, setHeroAnimation] = useState(false);

  useEffect(() => {
    // Trigger hero animation on mount
    setHeroAnimation(true);
  }, []);

  const handleGetStarted = () => {
    navigate('/register');
  };

  const handleContact = () => {
    window.location.href = 'mailto:consulting@kivity.app?subject=Business Consultation Inquiry';
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: isDarkMode ? '#0f172a' : '#ffffff' }}>
      {/* Header */}
      <Box sx={{ 
        py: 2, 
        px: 3,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        bgcolor: isDarkMode ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
      }}>
        <Logo variant="large" showText />
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <Button
            variant="outlined"
            onClick={handleContact}
            sx={{
              textTransform: 'none',
              borderRadius: 2,
              px: 3,
            }}
          >
            Contact
          </Button>
          <LanguageSwitcher />
        </Box>
      </Box>

      {/* Animated Hero Section */}
      <Box
        sx={{
          position: 'relative',
          minHeight: { xs: '80vh', md: '90vh' },
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
          background: isDarkMode
            ? 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)'
            : 'linear-gradient(135deg, #ffffff 0%, #f8fafc 50%, #ffffff 100%)',
        }}
      >
        {/* Animated Background Elements */}
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            opacity: 0.1,
            backgroundImage: `url(${heroImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            animation: heroAnimation ? 'fadeInScale 1.5s ease-out' : 'none',
            '@keyframes fadeInScale': {
              '0%': {
                opacity: 0,
                transform: 'scale(1.1)',
              },
              '100%': {
                opacity: 0.1,
                transform: 'scale(1)',
              },
            },
          }}
        />
        
        {/* Floating AI Elements */}
        <Box
          sx={{
            position: 'absolute',
            top: '20%',
            right: '10%',
            width: 100,
            height: 100,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #06B6D4, #8B5CF6)',
            opacity: 0.2,
            filter: 'blur(40px)',
            animation: 'float 6s ease-in-out infinite',
            '@keyframes float': {
              '0%, 100%': { transform: 'translateY(0px) translateX(0px)' },
              '50%': { transform: 'translateY(-30px) translateX(20px)' },
            },
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: '20%',
            left: '10%',
            width: 150,
            height: 150,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #10B981, #F59E0B)',
            opacity: 0.15,
            filter: 'blur(50px)',
            animation: 'floatReverse 8s ease-in-out infinite',
            '@keyframes floatReverse': {
              '0%, 100%': { transform: 'translateY(0px) translateX(0px)' },
              '50%': { transform: 'translateY(30px) translateX(-20px)' },
            },
          }}
        />

        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Box
                sx={{
                  animation: heroAnimation ? 'slideInLeft 1s ease-out' : 'none',
                  '@keyframes slideInLeft': {
                    '0%': {
                      opacity: 0,
                      transform: 'translateX(-50px)',
                    },
                    '100%': {
                      opacity: 1,
                      transform: 'translateX(0)',
                    },
                  },
                }}
              >
                <Chip
                  label="AI-Powered Business Solutions"
                  sx={{
                    mb: 3,
                    px: 3,
                    py: 1,
                    bgcolor: alpha('#06B6D4', 0.1),
                    color: '#06B6D4',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                  }}
                />

                <Typography
                  variant="h1"
                  sx={{
                    fontSize: { xs: '2.5rem', md: '4.5rem' },
                    fontWeight: 800,
                    mb: 3,
                    lineHeight: 1.1,
                    background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 50%, #EC4899 100%)',
                    backgroundClip: 'text',
                    textFillColor: 'transparent',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontFamily: '"Inter", "Poppins", "SF Pro Display", sans-serif',
                    letterSpacing: '-0.02em',
                  }}
                >
                  Transform Your Business with Intelligent AI Solutions
                </Typography>

                <Typography
                  variant="h5"
                  sx={{
                    mb: 4,
                    color: isDarkMode ? alpha('#ffffff', 0.8) : alpha('#000000', 0.7),
                    lineHeight: 1.6,
                    fontWeight: 400,
                  }}
                >
                  As a self-driven business consultant, I deliver cutting-edge AI knowledge and smart solutions 
                  tailored to your vertical industry challenges. Let's unlock your business potential together.
                </Typography>

                <Stack direction="row" spacing={2} flexWrap="wrap" sx={{ mb: 4 }}>
                  <Chip
                    icon={<CheckCircleIcon />}
                    label="Industry Expertise"
                    sx={{
                      bgcolor: alpha('#10B981', 0.1),
                      color: '#10B981',
                      fontWeight: 600,
                    }}
                  />
                  <Chip
                    icon={<CheckCircleIcon />}
                    label="AI Innovation"
                    sx={{
                      bgcolor: alpha('#8B5CF6', 0.1),
                      color: '#8B5CF6',
                      fontWeight: 600,
                    }}
                  />
                  <Chip
                    icon={<CheckCircleIcon />}
                    label="Proven Results"
                    sx={{
                      bgcolor: alpha('#F59E0B', 0.1),
                      color: '#F59E0B',
                      fontWeight: 600,
                    }}
                  />
                </Stack>

                <Stack direction="row" spacing={2} flexWrap="wrap">
                  <Button
                    variant="contained"
                    size="large"
                    onClick={handleContact}
                    endIcon={<ArrowForwardIcon />}
                    sx={{
                      px: 4,
                      py: 1.5,
                      fontSize: '1.1rem',
                      fontWeight: 600,
                      borderRadius: 2,
                      background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: '0 10px 30px rgba(6, 182, 212, 0.4)',
                        background: 'linear-gradient(135deg, #0891b2 0%, #7c3aed 100%)',
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    Schedule Consultation
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    onClick={handleGetStarted}
                    sx={{
                      px: 4,
                      py: 1.5,
                      fontSize: '1.1rem',
                      fontWeight: 600,
                      borderRadius: 2,
                      borderColor: isDarkMode ? '#ffffff' : '#000000',
                      color: isDarkMode ? '#ffffff' : '#000000',
                      '&:hover': {
                        borderColor: '#06B6D4',
                        color: '#06B6D4',
                        bgcolor: alpha('#06B6D4', 0.05),
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    Explore Solutions
                  </Button>
                </Stack>
              </Box>
            </Grid>

            <Grid item xs={12} md={6}>
              <Box
                sx={{
                  position: 'relative',
                  animation: heroAnimation ? 'slideInRight 1s ease-out 0.3s both' : 'none',
                  '@keyframes slideInRight': {
                    '0%': {
                      opacity: 0,
                      transform: 'translateX(50px)',
                    },
                    '100%': {
                      opacity: 1,
                      transform: 'translateX(0)',
                    },
                  },
                }}
              >
                <Box
                  sx={{
                    borderRadius: 4,
                    overflow: 'hidden',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                    position: 'relative',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2), rgba(139, 92, 246, 0.2))',
                      zIndex: 1,
                    },
                  }}
                >
                  <Box
                    component="img"
                    src={heroImage}
                    alt="AI Business Solutions"
                    sx={{
                      width: '100%',
                      height: { xs: 300, md: 500 },
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                </Box>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Services Section */}
      <Container maxWidth="lg" sx={{ py: { xs: 8, md: 12 } }}>
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Chip
            label="Our Expertise"
            sx={{
              mb: 2,
              px: 3,
              py: 1,
              bgcolor: alpha('#8B5CF6', 0.1),
              color: '#8B5CF6',
              fontWeight: 600,
            }}
          />
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', md: '3.5rem' },
              fontWeight: 800,
              mb: 2,
              color: isDarkMode ? '#ffffff' : '#1f2937',
              fontFamily: '"Inter", "Poppins", "SF Pro Display", sans-serif',
              letterSpacing: '-0.02em',
            }}
          >
            Comprehensive AI Solutions for Your Industry
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
              maxWidth: '700px',
              mx: 'auto',
            }}
          >
            Leveraging the latest AI technologies to solve complex business challenges across vertical industries
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {services.map((service, index) => (
            <Grid item xs={12} sm={6} md={3} key={service.key}>
              <Card
                sx={{
                  height: '100%',
                  border: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
                  borderRadius: 3,
                  transition: 'all 0.3s ease',
                  overflow: 'hidden',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
                    borderColor: '#06B6D4',
                  },
                }}
              >
                <Box
                  sx={{
                    height: 200,
                    backgroundImage: `url(${service.image})`,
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
                      background: 'linear-gradient(to bottom, transparent, rgba(0,0,0,0.7))',
                    },
                  }}
                />
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ mb: 2, mt: -4, position: 'relative', zIndex: 1 }}>
                    <Paper
                      elevation={4}
                      sx={{
                        display: 'inline-flex',
                        p: 2,
                        borderRadius: 2,
                        bgcolor: isDarkMode ? '#1e293b' : '#ffffff',
                      }}
                    >
                      {service.icon}
                    </Paper>
                  </Box>
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 700,
                      mb: 1,
                      fontFamily: '"Inter", "Poppins", sans-serif',
                    }}
                  >
                    {service.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {service.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Case Studies Section */}
      <Box sx={{ bgcolor: isDarkMode ? '#1e293b' : '#f8fafc', py: { xs: 8, md: 12 } }}>
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', mb: 8 }}>
            <Chip
              label="Success Stories"
              sx={{
                mb: 2,
                px: 3,
                py: 1,
                bgcolor: alpha('#10B981', 0.1),
                color: '#10B981',
                fontWeight: 600,
              }}
            />
            <Typography
              variant="h2"
              sx={{
                fontSize: { xs: '2rem', md: '3.5rem' },
                fontWeight: 800,
                mb: 2,
                color: isDarkMode ? '#ffffff' : '#1f2937',
                fontFamily: '"Inter", "Poppins", "SF Pro Display", sans-serif',
                letterSpacing: '-0.02em',
              }}
            >
              Real-World Impact Across Industries
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
                maxWidth: '700px',
                mx: 'auto',
              }}
            >
              Discover how AI-driven solutions have transformed businesses across various sectors
            </Typography>
          </Box>

          <Grid container spacing={4}>
            {caseStudies.map((study, index) => (
              <Grid item xs={12} md={6} key={study.id}>
                <Card
                  sx={{
                    height: '100%',
                    border: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
                    borderRadius: 3,
                    overflow: 'hidden',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
                    },
                  }}
                >
                  <Box
                    sx={{
                      height: 250,
                      backgroundImage: `url(${study.image})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      position: 'relative',
                    }}
                  />
                  <CardContent sx={{ p: 4 }}>
                    <Chip
                      label={study.industry}
                      sx={{
                        mb: 2,
                        bgcolor: alpha('#06B6D4', 0.1),
                        color: '#06B6D4',
                        fontWeight: 600,
                      }}
                    />
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        mb: 2,
                        color: isDarkMode ? '#ffffff' : '#1f2937',
                      }}
                    >
                      Challenge
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                      {study.challenge}
                    </Typography>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 700,
                        mb: 2,
                        color: isDarkMode ? '#ffffff' : '#1f2937',
                      }}
                    >
                      Solution
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                      {study.solution}
                    </Typography>
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: 2,
                        bgcolor: alpha('#10B981', 0.1),
                        borderLeft: '4px solid #10B981',
                      }}
                    >
                      <Typography
                        variant="body1"
                        sx={{
                          fontWeight: 600,
                          color: '#10B981',
                        }}
                      >
                        Result: {study.result}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Why Choose Section */}
      <Container maxWidth="lg" sx={{ py: { xs: 8, md: 12 } }}>
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', md: '3.5rem' },
              fontWeight: 800,
              mb: 2,
              color: isDarkMode ? '#ffffff' : '#1f2937',
              fontFamily: '"Inter", "Poppins", "SF Pro Display", sans-serif',
              letterSpacing: '-0.02em',
            }}
          >
            Why Partner With Us
          </Typography>
        </Box>

        <Grid container spacing={4}>
          <Grid item xs={12} md={4}>
            <Box sx={{ textAlign: 'center', p: 3 }}>
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  bgcolor: alpha('#06B6D4', 0.1),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 3,
                }}
              >
                <LightbulbIcon sx={{ fontSize: 40, color: '#06B6D4' }} />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
                Latest AI Knowledge
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Stay ahead with cutting-edge AI technologies and methodologies applied to your specific industry challenges
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ textAlign: 'center', p: 3 }}>
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  bgcolor: alpha('#8B5CF6', 0.1),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 3,
                }}
              >
                <WorkIcon sx={{ fontSize: 40, color: '#8B5CF6' }} />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
                Industry Expertise
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Deep understanding of vertical industry challenges with proven solutions across multiple sectors
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ textAlign: 'center', p: 3 }}>
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  bgcolor: alpha('#10B981', 0.1),
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 3,
                }}
              >
                <TrendingUpIcon sx={{ fontSize: 40, color: '#10B981' }} />
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
                Measurable Results
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Data-driven approach with clear KPIs and ROI tracking to ensure your investment delivers value
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Container>

      {/* CTA Section */}
      <Box
        sx={{
          bgcolor: isDarkMode ? '#1e293b' : '#f8fafc',
          py: { xs: 8, md: 12 },
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Container maxWidth="md">
          <Box sx={{ textAlign: 'center' }}>
            <Typography
              variant="h2"
              sx={{
                fontSize: { xs: '2rem', md: '3.5rem' },
                fontWeight: 800,
                mb: 3,
                color: isDarkMode ? '#ffffff' : '#1f2937',
                fontFamily: '"Inter", "Poppins", "SF Pro Display", sans-serif',
                letterSpacing: '-0.02em',
              }}
            >
              Ready to Transform Your Business?
            </Typography>
            <Typography
              variant="h6"
              sx={{
                mb: 4,
                color: isDarkMode ? alpha('#ffffff', 0.7) : alpha('#000000', 0.6),
                maxWidth: '600px',
                mx: 'auto',
              }}
            >
              Let's discuss how AI can solve your specific business challenges and drive measurable results
            </Typography>
            <Button
              variant="contained"
              size="large"
              onClick={handleContact}
              endIcon={<ArrowForwardIcon />}
              sx={{
                px: 6,
                py: 2,
                fontSize: '1.2rem',
                fontWeight: 600,
                borderRadius: 2,
                background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: '0 10px 30px rgba(6, 182, 212, 0.4)',
                  background: 'linear-gradient(135deg, #0891b2 0%, #7c3aed 100%)',
                },
                transition: 'all 0.3s ease',
              }}
            >
              Schedule Free Consultation
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ textAlign: 'center', py: 4, borderTop: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}` }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          AI-Powered Business Solutions & Consulting
        </Typography>
        <Stack
          direction="row"
          spacing={3}
          justifyContent="center"
          sx={{ mt: 2 }}
        >
          <Button
            component={RouterLink}
            to="/about"
            size="small"
            color="inherit"
            sx={{ textTransform: 'none' }}
          >
            About
          </Button>
          <Button
            href="mailto:consulting@kivity.app"
            size="small"
            color="inherit"
            sx={{ textTransform: 'none' }}
          >
            Contact
          </Button>
          <Button
            size="small"
            color="inherit"
            sx={{ textTransform: 'none' }}
          >
            Privacy Policy
          </Button>
        </Stack>
      </Box>
    </Box>
  );
};

export default ModernLanding;
