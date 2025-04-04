import React from 'react';
import { Container, Typography, Box, Breadcrumbs, Link, Paper, Divider, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Home as HomeIcon, ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import Logo from '../components/Logo';

const Terms = () => {
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      {/* Logo and Header */}
      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
        <Logo variant="large" />
      </Box>
      
      <Breadcrumbs sx={{ mb: 3 }}>
        <Link 
          component={RouterLink} 
          to="/" 
          color="inherit"
          sx={{ display: 'flex', alignItems: 'center' }}
        >
          <HomeIcon sx={{ mr: 0.5, fontSize: 20 }} />
          Home
        </Link>
        <Typography color="text.primary">Terms of Service</Typography>
      </Breadcrumbs>

      <Paper elevation={2} sx={{ p: { xs: 2, md: 4 }, borderRadius: 2 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Terms of Service
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" gutterBottom>
          Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
        </Typography>
        
        <Divider sx={{ my: 3 }} />
        
        <Box>
          <Typography variant="h6" gutterBottom>
            1. Acceptance of Terms
          </Typography>
          <Typography paragraph>
            By accessing or using the Kivity application ("the App"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the App.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            2. Description of Service
          </Typography>
          <Typography paragraph>
            Kivity is an after-school activity scheduler that helps parents manage their children's activities. The service includes features for scheduling, tracking, and managing after-school activities, with both free and premium tiers available.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            3. User Accounts
          </Typography>
          <Typography paragraph>
            To use certain features of the App, you must register for an account. You agree to provide accurate and complete information when creating your account and to update this information to keep it current. You are responsible for maintaining the security of your account and password. Kivity cannot and will not be liable for any loss or damage resulting from your failure to comply with this security obligation.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            4. User Content
          </Typography>
          <Typography paragraph>
            Users may submit content to the App, including but not limited to activity information, child profiles, and scheduling data. You retain all rights to your content, but grant Kivity a license to use, copy, and display such content as necessary to provide the service.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            5. Privacy
          </Typography>
          <Typography paragraph>
            Your use of the App is also governed by our Privacy Policy, which can be found <Link component={RouterLink} to="/privacy">here</Link>. By using the App, you consent to the collection and use of information as detailed in the Privacy Policy.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            6. Subscription Service and Billing
          </Typography>
          <Typography paragraph>
            Kivity offers both free and premium subscription services. By subscribing to our premium services, you agree to pay the fees as they become due. Subscriptions will automatically renew unless canceled before the renewal date. Refunds are available according to our refund policy.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            7. Restrictions
          </Typography>
          <Typography paragraph>
            You agree not to:
          </Typography>
          <Typography component="ul" sx={{ pl: 4 }}>
            <li>Use the App for any illegal purpose or in violation of any laws</li>
            <li>Violate the privacy or rights of other users</li>
            <li>Attempt to gain unauthorized access to any part of the App</li>
            <li>Use the App to transmit harmful code or interfere with its functionality</li>
            <li>Engage in any activity that interferes with other users' enjoyment of the App</li>
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            8. Termination
          </Typography>
          <Typography paragraph>
            Kivity reserves the right to terminate or suspend access to the App at any time, without prior notice, for conduct that we believe violates these Terms or is harmful to other users, us, or third parties, or for any other reason.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            9. Disclaimer of Warranties
          </Typography>
          <Typography paragraph>
            The App is provided "as is" and "as available" without warranties of any kind, either express or implied. Kivity does not warrant that the App will be uninterrupted or error-free.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            10. Limitation of Liability
          </Typography>
          <Typography paragraph>
            In no event shall Kivity be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use or inability to use the App.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            11. Changes to Terms
          </Typography>
          <Typography paragraph>
            Kivity reserves the right to modify these Terms at any time. We will provide notice of significant changes through the App or by email. Your continued use of the App after such modifications constitutes your acceptance of the revised Terms.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            12. Governing Law
          </Typography>
          <Typography paragraph>
            These Terms shall be governed by and construed in accordance with the laws of the jurisdiction in which Kivity operates, without regard to its conflict of law provisions.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            13. Contact Information
          </Typography>
          <Typography paragraph>
            If you have any questions about these Terms, please contact us at support@kivity.app.
          </Typography>
        </Box>
        
        <Divider sx={{ my: 3 }} />
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Button 
            component={RouterLink} 
            to="/"
            startIcon={<ArrowBackIcon />}
            sx={{ mt: 2 }}
          >
            Back to Home
          </Button>
          <Button 
            component={RouterLink} 
            to="/privacy"
            variant="outlined"
            sx={{ mt: 2 }}
          >
            Privacy Policy
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default Terms; 