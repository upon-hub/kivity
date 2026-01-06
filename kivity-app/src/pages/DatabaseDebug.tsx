import React from 'react';
import { Box, Typography, Container, Divider, Button } from '@mui/material';
// import FirebasePermissionFixer from '../debug/FirebasePermissionFixer';
// import FirebaseConfigChecker from '../debug/FirebaseConfigChecker';
// import FirestoreRulesChecker from '../debug/FirestoreRulesChecker';
import NotificationServiceTest from '../debug/NotificationServiceTest';
import { useNavigate } from 'react-router-dom';

const DatabaseDebug: React.FC = () => {
  const navigate = useNavigate();
  
  return (
    <Container maxWidth="md">
      <Box sx={{ py: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Firebase Database Debugger
        </Typography>
        
        <Typography variant="body1" paragraph>
          This page provides comprehensive tools to diagnose and fix Firebase database connection and permission issues.
        </Typography>
        
        <Button 
          variant="outlined" 
          color="primary"
          onClick={() => navigate('/children')}
          sx={{ mb: 3 }}
        >
          Back to Children
        </Button>
        
        <Divider sx={{ mb: 3 }} />
        
        {/* Core Firebase Configuration Checker */}
        {/* <FirebaseConfigChecker /> */}
        
        {/* Firestore Rules Tester */}
        {/* <FirestoreRulesChecker /> */}
        
        <Typography variant="h5" sx={{ mt: 4, mb: 2 }}>
          Notification Service Testing
        </Typography>
        
        <NotificationServiceTest />
        
        <Typography variant="h5" sx={{ mt: 4, mb: 2 }}>
          Permission Testing Tools
        </Typography>
        
        {/* <FirebasePermissionFixer /> */}
      </Box>
    </Container>
  );
};

export default DatabaseDebug; 