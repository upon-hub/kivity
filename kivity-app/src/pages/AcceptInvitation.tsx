import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Paper,
  Container,
  CircularProgress,
  Alert
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { getDoc, doc, updateDoc, Timestamp } from '../config/firebase';
import { db } from '../config/firebase';

interface InvitationData {
  id: string;
  senderName: string;
  senderEmail: string;
  recipientEmail: string;
  childId: string;
  childName: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const AcceptInvitation: React.FC = () => {
  const { token } = useParams<{ token?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [invitationData, setInvitationData] = useState<InvitationData | null>(null);
  
  useEffect(() => {
    const processInvitation = async () => {
      if (!token) {
        setError('Invalid invitation link');
        setLoading(false);
        return;
      }
      
      try {
        // Decode token
        const decodedData = Buffer.from(token, 'base64').toString().split(':');
        if (decodedData.length !== 2) {
          throw new Error('Invalid invitation format');
        }
        
        const [invitationId, recipientEmail] = decodedData;
        
        // Check if user is logged in
        if (!user) {
          // Store invitation data in sessionStorage for after login
          sessionStorage.setItem('pendingInvitation', token);
          setError('Please login or register to accept this invitation');
          setLoading(false);
          return;
        }
        
        // Verify if the logged in user's email matches the invitation
        if (user.email !== recipientEmail) {
          setError(`This invitation was sent to ${recipientEmail}. Please login with that email address.`);
          setLoading(false);
          return;
        }
        
        // Fetch invitation data
        const invitationRef = doc(db, 'coParentInvitations', invitationId);
        const invitationDoc = await getDoc(invitationRef);
        
        if (!invitationDoc.exists()) {
          setError('Invitation not found or has been removed');
          setLoading(false);
          return;
        }
        
        const data = invitationDoc.data();
        
        // Check if invitation is still pending
        if (data.status !== 'pending') {
          setError(`This invitation has already been ${data.status}`);
          setLoading(false);
          return;
        }
        
        setInvitationData({
          id: invitationId,
          senderName: data.senderName || '',
          senderEmail: data.senderEmail || '',
          recipientEmail: data.recipientEmail || '',
          childId: data.childId || '',
          childName: data.childName || '',
          status: data.status || '',
          createdAt: data.createdAt ? new Date(data.createdAt.seconds * 1000) : new Date(),
          updatedAt: data.updatedAt ? new Date(data.updatedAt.seconds * 1000) : new Date()
        });
        
        setLoading(false);
      } catch (error: any) {
        console.error('Error processing invitation:', error);
        setError(error.message || 'Failed to process invitation');
        setLoading(false);
      }
    };
    
    processInvitation();
  }, [token, user]);
  
  const handleAccept = async () => {
    if (!invitationData || !invitationData.id) return;
    
    setLoading(true);
    try {
      // Update invitation status
      const invitationRef = doc(db, 'coParentInvitations', invitationData.id);
      await updateDoc(invitationRef, {
        status: 'accepted',
        updatedAt: Timestamp.fromDate(new Date())
      });
      
      // Navigate to children page
      setLoading(false);
      navigate('/children');
    } catch (error: any) {
      console.error('Error accepting invitation:', error);
      setError(error.message || 'Failed to accept invitation');
      setLoading(false);
    }
  };
  
  const handleReject = async () => {
    if (!invitationData || !invitationData.id) return;
    
    setLoading(true);
    try {
      // Update invitation status
      const invitationRef = doc(db, 'coParentInvitations', invitationData.id);
      await updateDoc(invitationRef, {
        status: 'rejected',
        updatedAt: Timestamp.fromDate(new Date())
      });
      
      // Navigate to dashboard
      setLoading(false);
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Error rejecting invitation:', error);
      setError(error.message || 'Failed to reject invitation');
      setLoading(false);
    }
  };
  
  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Processing invitation...
        </Typography>
      </Container>
    );
  }
  
  if (error) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8 }}>
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
          
          {!user && (
            <Box sx={{ mt: 3 }}>
              <Button 
                variant="contained" 
                color="primary" 
                onClick={() => navigate('/login')}
                sx={{ mr: 2 }}
              >
                Login
              </Button>
              <Button 
                variant="outlined" 
                onClick={() => navigate('/register')}
              >
                Register
              </Button>
            </Box>
          )}
          
          {user && invitationData && user.email !== invitationData.recipientEmail && (
            <Box sx={{ mt: 3 }}>
              <Button 
                variant="contained" 
                color="primary" 
                onClick={() => {
                  if (token) {
                    sessionStorage.setItem('pendingInvitation', token);
                  }
                  navigate('/logout');
                }}
              >
                Logout and Sign in with {invitationData.recipientEmail}
              </Button>
            </Box>
          )}
        </Paper>
      </Container>
    );
  }
  
  return (
    <Container maxWidth="sm" sx={{ mt: 8 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom align="center">
          Co-Parent Invitation
        </Typography>
        
        {invitationData && (
          <Box sx={{ my: 3 }}>
            <Typography variant="body1" paragraph>
              <strong>{invitationData.senderName}</strong> ({invitationData.senderEmail}) has invited you to co-parent.
            </Typography>
            
            <Typography variant="body1" paragraph>
              Child: <strong>{invitationData.childName}</strong>
            </Typography>
            
            <Typography variant="body1">
              By accepting this invitation, you'll be able to:
            </Typography>
            
            <ul>
              <li>View and manage this child's activities</li>
              <li>Add and edit activities</li>
              <li>Coordinate schedules efficiently</li>
            </ul>
          </Box>
        )}
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
          <Button 
            variant="outlined" 
            color="error"
            onClick={handleReject}
            disabled={loading}
          >
            Reject
          </Button>
          
          <Button 
            variant="contained" 
            color="primary"
            onClick={handleAccept}
            disabled={loading}
          >
            Accept Invitation
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default AcceptInvitation; 