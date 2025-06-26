import React from 'react';
import { Container, Typography, Box, Breadcrumbs, Link, Paper, Divider, Button, useTheme, useMediaQuery, alpha } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Home as HomeIcon, ArrowBack as ArrowBackIcon, GavelRounded as TermsIcon } from '@mui/icons-material';
import Logo from '../components/Logo';

const Terms = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';

  return (
    <Box 
      sx={{ 
        p: isMobile ? 1 : 2, 
        backgroundColor: isDarkMode ? '#121212' : '#f5f5f5', 
        minHeight: '100vh',
        color: isDarkMode ? '#EAEAEA' : '#333333'
      }}
    >
      <Container maxWidth="md" sx={{ py: 4 }}>
        {/* Logo and Header */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
          <Logo variant="large" color={isDarkMode ? "#fff" : "#06B6D4"} />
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
          <Typography color={isDarkMode ? '#EAEAEA' : '#333333'}>Terms of Service</Typography>
        </Breadcrumbs>

        <Paper 
          elevation={0} 
          sx={{ 
            p: { xs: 2, md: 4 }, 
            borderRadius: '16px',
            background: isDarkMode 
              ? 'linear-gradient(135deg, rgba(244, 114, 182, 0.15) 0%, rgba(168, 85, 247, 0.15) 100%)'
              : 'linear-gradient(135deg, rgba(244, 114, 182, 0.05) 0%, rgba(168, 85, 247, 0.05) 100%)',
            backdropFilter: 'blur(10px)',
            border: isDarkMode 
              ? '1px solid rgba(244, 114, 182, 0.3)'
              : '1px solid rgba(244, 114, 182, 0.1)',
            boxShadow: isDarkMode
              ? '0 4px 20px rgba(0, 0, 0, 0.2), 0 0 10px rgba(244, 114, 182, 0.2) inset'
              : '0 4px 20px rgba(0, 0, 0, 0.05), 0 0 10px rgba(244, 114, 182, 0.05) inset',
            backgroundColor: isDarkMode ? '#121212' : '#ffffff'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <TermsIcon 
              sx={{ 
                fontSize: '2.5rem', 
                color: isDarkMode ? '#F472B6' : '#F472B6'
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
              Terms of Service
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
              1. Acceptance of Terms
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              By accessing or using the Kivity application ("the App"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the App.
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
              2. Description of Service
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              Kivity is an after-school activity scheduler that helps parents manage their children's activities. The service includes features for scheduling, tracking, and managing after-school activities, with both free and premium tiers available.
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
              3. User Accounts
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              To use certain features of the App, you must register for an account. You agree to provide accurate and complete information when creating your account and to update this information to keep it current. You are responsible for maintaining the security of your account and password. Kivity cannot and will not be liable for any loss or damage resulting from your failure to comply with this security obligation.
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
              4. User Content
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              Users may submit content to the App, including but not limited to activity information, child profiles, and scheduling data. You retain all rights to your content, but grant Kivity a license to use, copy, and display such content as necessary to provide the service.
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
              5. Privacy
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              Your use of the App is also governed by our Privacy Policy, which can be found{' '}
              <Link 
                component={RouterLink} 
                to="/privacy"
                sx={{ 
                  color: isDarkMode ? '#06B6D4' : '#06B6D4',
                  textDecoration: 'none',
                  '&:hover': {
                    textDecoration: 'underline'
                  }
                }}
              >
                here
              </Link>
              . By using the App, you consent to the collection and use of information as detailed in the Privacy Policy.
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
              6. Subscription Service and Billing
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              Kivity offers both free and premium subscription services. By subscribing to our premium services, you agree to pay the fees as they become due. Subscriptions will automatically renew unless canceled before the renewal date. Refunds are available according to our refund policy.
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
              7. Restrictions
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              You agree not to:
            </Typography>
            <Typography 
              component="ul" 
              sx={{ 
                pl: 4,
                '& li': { 
                  marginBottom: 1,
                  fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                  color: isDarkMode ? '#EAEAEA' : '#333333',
                  lineHeight: 1.6
                }
              }}
            >
              <li>Use the App for any illegal purpose or in violation of any laws</li>
              <li>Violate the privacy or rights of other users</li>
              <li>Attempt to gain unauthorized access to any part of the App</li>
              <li>Use the App to transmit harmful code or interfere with its functionality</li>
              <li>Engage in any activity that interferes with other users' enjoyment of the App</li>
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
              8. Termination
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              Kivity reserves the right to terminate or suspend access to the App at any time, without prior notice, for conduct that we believe violates these Terms or is harmful to other users, us, or third parties, or for any other reason.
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
              9. Disclaimer of Warranties
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              The App is provided "as is" and "as available" without warranties of any kind, either express or implied. Kivity does not warrant that the App will be uninterrupted or error-free.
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
              10. Limitation of Liability
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              In no event shall Kivity be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use or inability to use the App.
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
              11. Changes to Terms
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              Kivity reserves the right to modify these Terms at any time. We will provide notice of significant changes through the App or by email. Your continued use of the App after such modifications constitutes your acceptance of the revised Terms.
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
              12. Governing Law
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              These Terms shall be governed by and construed in accordance with the laws of the jurisdiction in which Kivity operates, without regard to its conflict of law provisions.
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
              13. Contact Information
            </Typography>
            <Typography 
              paragraph
              sx={{ 
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                color: isDarkMode ? '#EAEAEA' : '#333333',
                lineHeight: 1.6
              }}
            >
              If you have any questions about these Terms, please contact us at support@kivity.app.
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
                borderColor: isDarkMode ? 'rgba(244, 114, 182, 0.5)' : 'rgba(244, 114, 182, 0.3)',
                color: isDarkMode ? '#F472B6' : '#F472B6',
                '&:hover': {
                  borderColor: '#F472B6',
                  backgroundColor: isDarkMode ? 'rgba(244, 114, 182, 0.1)' : 'rgba(244, 114, 182, 0.05)',
                }
              }}
            >
              Back to Home
            </Button>
            <Button 
              component={RouterLink} 
              to="/privacy"
              variant="contained"
              sx={{ 
                borderRadius: '12px',
                background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
                textTransform: 'none',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                boxShadow: '0 4px 12px rgba(6, 182, 212, 0.3)',
                '&:hover': {
                  boxShadow: '0 6px 16px rgba(6, 182, 212, 0.45)',
                }
              }}
            >
              Privacy Policy
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default Terms; 