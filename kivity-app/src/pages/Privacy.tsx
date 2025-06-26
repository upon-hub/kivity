import React from 'react';
import { Container, Typography, Box, Breadcrumbs, Link, Paper, Divider, Button, useTheme, useMediaQuery, alpha } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Home as HomeIcon, ArrowBack as ArrowBackIcon, PrivacyTip as PrivacyIcon } from '@mui/icons-material';
import Logo from '../components/Logo';
import { glassmorphismStyles, backgroundPatterns, animations } from '../styles/glassmorphism';

const Privacy = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';

  return (
    <Box 
      sx={{ 
        ...backgroundPatterns.meshGradient(theme),
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Animated background overlay */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          ...backgroundPatterns.animatedGradient(theme),
          opacity: 0.05,
          zIndex: 0,
        }}
      />
      <Container maxWidth="md" sx={{ py: 6, position: 'relative', zIndex: 1 }}>
        {/* Logo and Header */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          mb: 5,
          ...animations.float,
        }}>
          <Logo variant="large" color={isDarkMode ? "#0A84FF" : "#007AFF"} />
        </Box>
        
        <Breadcrumbs 
          sx={{ 
            mb: 3,
            '& .MuiBreadcrumbs-separator': {
              color: isDarkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)'
            }
          }}
        >
          <Link 
            component={RouterLink} 
            to="/" 
            color="inherit"
            sx={{ 
              display: 'flex', 
              alignItems: 'center',
              color: isDarkMode ? '#06B6D4' : '#06B6D4',
              '&:hover': {
                color: isDarkMode ? '#3B82F6' : '#3B82F6',
              }
            }}
          >
            <HomeIcon sx={{ mr: 0.5, fontSize: 20 }} />
            Home
          </Link>
          <Typography color={isDarkMode ? '#EAEAEA' : '#333333'}>Privacy Policy</Typography>
        </Breadcrumbs>

        <Paper 
          sx={{ 
            p: { xs: 3, md: 6 }, 
            ...glassmorphismStyles.hero(theme),
            ...animations.scaleIn,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <PrivacyIcon 
              sx={{ 
                fontSize: '2.5rem', 
                color: isDarkMode ? '#06B6D4' : '#06B6D4'
              }} 
            />
            <Typography 
              variant="h4" 
              component="h1" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#FFFFFF' : '#333333'
              }}
            >
              Privacy Policy
            </Typography>
          </Box>
          <Typography 
            variant="subtitle1" 
            color="text.secondary" 
            gutterBottom
            sx={{ 
              fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
              color: isDarkMode ? '#9CA3AF' : '#666666',
              mb: 3
            }}
          >
            Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </Typography>
          
          <Divider sx={{ 
            my: 3, 
            borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' 
          }} />
          
          <Box>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              At Kivity, we take your privacy seriously. This Privacy Policy describes how we collect, use, and share information about you when you use our application.
            </Typography>

            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#06B6D4' : '#06B6D4',
                mt: 4,
                mb: 2
              }}
            >
              1. Information We Collect
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              We collect the following types of information:
            </Typography>
            <Typography 
              component="ul" 
              sx={{ 
                pl: 4,
                '& li': { 
                  marginBottom: 1,
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  color: isDarkMode ? '#EAEAEA' : '#333333',
                },
                '& strong': {
                  color: isDarkMode ? '#06B6D4' : '#06B6D4',
                  fontWeight: 600
                }
              }}
            >
              <li>
                <strong>Account Information:</strong> When you create an account, we collect your name, email address, and password.
              </li>
              <li>
                <strong>Profile Information:</strong> Information you provide in your user profile, such as phone number and preferences.
              </li>
              <li>
                <strong>Child Information:</strong> Information about your children, including names, ages, and activities they participate in.
              </li>
              <li>
                <strong>Activity Data:</strong> Information about scheduled activities, including dates, times, locations, and notes.
              </li>
              <li>
                <strong>Usage Information:</strong> Data about how you interact with our application, including log data, device information, and analytics.
              </li>
            </Typography>
            
            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#F472B6' : '#F472B6',
                mt: 4,
                mb: 2
              }}
            >
              2. How We Use Your Information
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              We use the information we collect to:
            </Typography>
            <Typography 
              component="ul" 
              sx={{ 
                pl: 4,
                '& li': { 
                  marginBottom: 1,
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  color: isDarkMode ? '#EAEAEA' : '#333333',
                }
              }}
            >
              <li>Provide, maintain, and improve our services</li>
              <li>Process transactions and send related information</li>
              <li>Send notifications, updates, and support messages</li>
              <li>Respond to your comments and questions</li>
              <li>Understand how users interact with our application</li>
              <li>Personalize your experience and provide content</li>
              <li>Protect against misuse and unauthorized access</li>
            </Typography>
            
            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#A855F7' : '#A855F7',
                mt: 4,
                mb: 2
              }}
            >
              3. Sharing Your Information
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              We may share your information in the following circumstances:
            </Typography>
            <Typography 
              component="ul" 
              sx={{ 
                pl: 4,
                '& li': { 
                  marginBottom: 1,
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  color: isDarkMode ? '#EAEAEA' : '#333333',
                },
                '& strong': {
                  color: isDarkMode ? '#A855F7' : '#A855F7',
                  fontWeight: 600
                }
              }}
            >
              <li>
                <strong>With Other Users:</strong> If you use co-parenting features (premium tier), information may be shared with co-parents you've connected with.
              </li>
              <li>
                <strong>Service Providers:</strong> We may share information with third-party vendors who help us provide the service.
              </li>
              <li>
                <strong>Legal Requirements:</strong> When required by law or to protect our rights.
              </li>
              <li>
                <strong>Business Transfers:</strong> In connection with a sale, merger, or acquisition of all or part of our company.
              </li>
            </Typography>
            
            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#06B6D4' : '#06B6D4',
                mt: 4,
                mb: 2
              }}
            >
              4. Data Security
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              We implement appropriate security measures to protect your personal information from unauthorized access, alteration, or disclosure. However, no method of transmission over the Internet is 100% secure, and we cannot guarantee absolute security.
            </Typography>
            
            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#F472B6' : '#F472B6',
                mt: 4,
                mb: 2
              }}
            >
              5. Children's Privacy
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              Our application is intended for use by parents and caregivers. We do not knowingly collect personal information directly from children under the age of 13. Information about children is provided by their parents or legal guardians.
            </Typography>
            
            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#A855F7' : '#A855F7',
                mt: 4,
                mb: 2
              }}
            >
              6. Your Rights and Choices
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              You have certain rights regarding your personal information:
            </Typography>
            <Typography 
              component="ul" 
              sx={{ 
                pl: 4,
                '& li': { 
                  marginBottom: 1,
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  color: isDarkMode ? '#EAEAEA' : '#333333',
                }
              }}
            >
              <li>Access and update your account information through your profile settings</li>
              <li>Opt-out of promotional emails by following the unsubscribe instructions</li>
              <li>Request deletion of your account and associated data</li>
              <li>Choose whether to share information with co-parents or caregivers</li>
            </Typography>
            
            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#06B6D4' : '#06B6D4',
                mt: 4,
                mb: 2
              }}
            >
              7. Data Retention
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              We retain your information for as long as your account is active or as needed to provide services. We may retain certain information as required by law or for legitimate business purposes.
            </Typography>
            
            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#F472B6' : '#F472B6',
                mt: 4,
                mb: 2
              }}
            >
              8. International Data Transfers
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              Your information may be transferred to, and processed in, countries other than your country of residence, including the United States. These countries may have different data protection laws.
            </Typography>
            
            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#A855F7' : '#A855F7',
                mt: 4,
                mb: 2
              }}
            >
              9. Third-Party Services
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              Our application may contain links to third-party websites or services that are not owned or controlled by Kivity. We have no control over and assume no responsibility for the content, privacy policies, or practices of any third-party services.
            </Typography>
            
            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#06B6D4' : '#06B6D4',
                mt: 4,
                mb: 2
              }}
            >
              10. Changes to This Privacy Policy
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date. You are advised to review this Privacy Policy periodically for any changes.
            </Typography>
            
            <Typography 
              variant="h6" 
              gutterBottom
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#F472B6' : '#F472B6',
                mt: 4,
                mb: 2
              }}
            >
              11. Contact Us
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              If you have any questions about this Privacy Policy, please contact us at privacy@kivity.app.
            </Typography>
          </Box>
          
          <Divider sx={{ 
            my: 3, 
            borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' 
          }} />
          
          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
            <Button 
              component={RouterLink} 
              to="/"
              startIcon={<ArrowBackIcon />}
              sx={{ 
                borderRadius: '12px',
                textTransform: 'none',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                borderColor: isDarkMode ? 'rgba(6, 182, 212, 0.5)' : 'rgba(6, 182, 212, 0.3)',
                color: isDarkMode ? '#06B6D4' : '#06B6D4',
                '&:hover': {
                  borderColor: '#06B6D4',
                  backgroundColor: isDarkMode ? 'rgba(6, 182, 212, 0.1)' : 'rgba(6, 182, 212, 0.05)',
                }
              }}
            >
              Back to Home
            </Button>
            <Button 
              component={RouterLink} 
              to="/terms"
              variant="contained"
              sx={{ 
                borderRadius: '12px',
                background: 'linear-gradient(45deg, #F472B6 30%, #A855F7 90%)',
                textTransform: 'none',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                boxShadow: '0 4px 12px rgba(244, 114, 182, 0.3)',
                '&:hover': {
                  boxShadow: '0 6px 16px rgba(244, 114, 182, 0.45)',
                }
              }}
            >
              Terms of Service
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default Privacy; 