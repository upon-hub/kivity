import React from 'react';
import { Container, Typography, Box, Breadcrumbs, Link, Paper, Divider, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Home as HomeIcon, ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import Logo from '../components/Logo';

const Privacy = () => {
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
        <Typography color="text.primary">Privacy Policy</Typography>
      </Breadcrumbs>

      <Paper elevation={2} sx={{ p: { xs: 2, md: 4 }, borderRadius: 2 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Privacy Policy
        </Typography>
        <Typography variant="subtitle1" color="text.secondary" gutterBottom>
          Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
        </Typography>
        
        <Divider sx={{ my: 3 }} />
        
        <Box>
          <Typography paragraph>
            At Kivity, we take your privacy seriously. This Privacy Policy describes how we collect, use, and share information about you when you use our application.
          </Typography>

          <Typography variant="h6" gutterBottom>
            1. Information We Collect
          </Typography>
          <Typography paragraph>
            We collect the following types of information:
          </Typography>
          <Typography component="ul" sx={{ pl: 4 }}>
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
          
          <Typography variant="h6" gutterBottom>
            2. How We Use Your Information
          </Typography>
          <Typography paragraph>
            We use the information we collect to:
          </Typography>
          <Typography component="ul" sx={{ pl: 4 }}>
            <li>Provide, maintain, and improve our services</li>
            <li>Process transactions and send related information</li>
            <li>Send notifications, updates, and support messages</li>
            <li>Respond to your comments and questions</li>
            <li>Understand how users interact with our application</li>
            <li>Personalize your experience and provide content</li>
            <li>Protect against misuse and unauthorized access</li>
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            3. Sharing Your Information
          </Typography>
          <Typography paragraph>
            We may share your information in the following circumstances:
          </Typography>
          <Typography component="ul" sx={{ pl: 4 }}>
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
          
          <Typography variant="h6" gutterBottom>
            4. Data Security
          </Typography>
          <Typography paragraph>
            We implement appropriate security measures to protect your personal information from unauthorized access, alteration, or disclosure. However, no method of transmission over the Internet is 100% secure, and we cannot guarantee absolute security.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            5. Children's Privacy
          </Typography>
          <Typography paragraph>
            Our application is intended for use by parents and caregivers. We do not knowingly collect personal information directly from children under the age of 13. Information about children is provided by their parents or legal guardians.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            6. Your Rights and Choices
          </Typography>
          <Typography paragraph>
            You have certain rights regarding your personal information:
          </Typography>
          <Typography component="ul" sx={{ pl: 4 }}>
            <li>Access and update your account information through your profile settings</li>
            <li>Opt-out of promotional emails by following the unsubscribe instructions</li>
            <li>Request deletion of your account and associated data</li>
            <li>Choose whether to share information with co-parents or caregivers</li>
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            7. Data Retention
          </Typography>
          <Typography paragraph>
            We retain your information for as long as your account is active or as needed to provide services. We may retain certain information as required by law or for legitimate business purposes.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            8. International Data Transfers
          </Typography>
          <Typography paragraph>
            Your information may be transferred to, and processed in, countries other than your country of residence, including the United States. These countries may have different data protection laws.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            9. Third-Party Services
          </Typography>
          <Typography paragraph>
            Our application may contain links to third-party websites or services that are not owned or controlled by Kivity. We have no control over and assume no responsibility for the content, privacy policies, or practices of any third-party services.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            10. Changes to This Privacy Policy
          </Typography>
          <Typography paragraph>
            We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date. You are advised to review this Privacy Policy periodically for any changes.
          </Typography>
          
          <Typography variant="h6" gutterBottom>
            11. Contact Us
          </Typography>
          <Typography paragraph>
            If you have any questions about this Privacy Policy, please contact us at privacy@kivity.app.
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
            to="/terms"
            variant="outlined"
            sx={{ mt: 2 }}
          >
            Terms of Service
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default Privacy; 