import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Card,
  CardContent,
  Divider,
  IconButton,
  Tooltip,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  Email as EmailIcon,
  Send as SendIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Visibility as VisibilityIcon,
  Settings as SettingsIcon,
  TestTube as TestTubeIcon,
} from '@mui/icons-material';
import { collection, getDocs, query, where, orderBy, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../config/firebase';
import { getReceivedInvitations, getSentInvitations } from '../../services/coParentService';
import { getUserProfile } from '../../services/userService';
import { testEmailConfiguration } from '../../services/emailService';

interface CoParentInvitation {
  id: string;
  senderId: string;
  senderEmail: string;
  senderName: string;
  recipientEmail: string;
  childId: string;
  childName: string;
  status: 'pending' | 'accepted' | 'rejected' | 'removed';
  createdAt: string;
  updatedAt: string;
}

interface EmailLog {
  id: string;
  type: string;
  invitationId?: string;
  to: string;
  from: string;
  subject: string;
  status: string;
  createdAt: any;
  note?: string;
}

interface SMTPConfig {
  host: string;
  port: number;
  user: string;
  secure: boolean;
  enabled: boolean;
}

const InvitationAndEmailAdmin: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Invitations state
  const [allInvitations, setAllInvitations] = useState<CoParentInvitation[]>([]);
  const [selectedInvitation, setSelectedInvitation] = useState<CoParentInvitation | null>(null);
  const [invitationDialogOpen, setInvitationDialogOpen] = useState(false);
  const [invitationFilter, setInvitationFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all');
  
  // Email logs state
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [emailTestDialogOpen, setEmailTestDialogOpen] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [testingEmail, setTestingEmail] = useState(false);
  
  // SMTP config state
  const [smtpConfig, setSmtpConfig] = useState<SMTPConfig>({
    host: '',
    port: 587,
    user: '',
    secure: false,
    enabled: false,
  });
  const [smtpConfigDialogOpen, setSmtpConfigDialogOpen] = useState(false);
  const [smtpPassword, setSmtpPassword] = useState('');

  // Load all invitations
  const loadAllInvitations = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const invitationsRef = collection(db, 'coParentInvitations');
      const q = query(invitationsRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const invitations: CoParentInvitation[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        invitations.push({
          id: doc.id,
          senderId: data.senderId || '',
          senderEmail: data.senderEmail || '',
          senderName: data.senderName || '',
          recipientEmail: data.recipientEmail || '',
          childId: data.childId || '',
          childName: data.childName || '',
          status: data.status || 'pending',
          createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt || new Date().toISOString(),
        });
      });
      
      setAllInvitations(invitations);
      setSuccess(`Loaded ${invitations.length} invitations`);
    } catch (err: any) {
      console.error('Error loading invitations:', err);
      setError(`Failed to load invitations: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Load email logs
  const loadEmailLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const emailLogsRef = collection(db, 'emailLogs');
      const q = query(emailLogsRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const logs: EmailLog[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        logs.push({
          id: doc.id,
          type: data.type || '',
          invitationId: data.invitationId,
          to: data.to || '',
          from: data.from || '',
          subject: data.subject || '',
          status: data.status || 'unknown',
          createdAt: data.createdAt,
          note: data.note,
        });
      });
      
      setEmailLogs(logs);
      setSuccess(`Loaded ${logs.length} email logs`);
    } catch (err: any) {
      console.error('Error loading email logs:', err);
      setError(`Failed to load email logs: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Load SMTP config (from Firestore settings collection)
  const loadSMTPConfig = async () => {
    try {
      const settingsRef = doc(db, 'settings', 'smtp');
      const settingsDoc = await getDoc(settingsRef);
      
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        setSmtpConfig({
          host: data.host || '',
          port: data.port || 587,
          user: data.user || '',
          secure: data.secure || false,
          enabled: data.enabled || false,
        });
      }
    } catch (err: any) {
      console.error('Error loading SMTP config:', err);
      // Don't show error for missing config
    }
  };

  // Save SMTP config
  const saveSMTPConfig = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const settingsRef = doc(db, 'settings', 'smtp');
      await updateDoc(settingsRef, {
        host: smtpConfig.host,
        port: smtpConfig.port,
        user: smtpConfig.user,
        secure: smtpConfig.secure,
        enabled: smtpConfig.enabled,
        updatedAt: new Date(),
        // Note: Password should be stored securely, not in Firestore
        // In production, use Firebase Functions config or Secret Manager
      });
      
      if (smtpPassword) {
        // In production, update Firebase Functions config
        console.warn('SMTP password should be configured via Firebase Functions config, not stored in Firestore');
      }
      
      setSuccess('SMTP configuration saved successfully');
      setSmtpConfigDialogOpen(false);
      setSmtpPassword('');
    } catch (err: any) {
      console.error('Error saving SMTP config:', err);
      setError(`Failed to save SMTP config: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Test email
  const handleTestEmail = async () => {
    if (!testEmailAddress) {
      setError('Please enter an email address');
      return;
    }
    
    try {
      setTestingEmail(true);
      setError(null);
      
      const success = await testEmailConfiguration(testEmailAddress);
      
      if (success) {
        setSuccess('Email test completed! Check the email logs for details.');
      } else {
        setError('Email test failed. Check email logs and SMTP configuration.');
      }
    } catch (err: any) {
      console.error('Error testing email:', err);
      setError(`Email test failed: ${err.message}`);
    } finally {
      setTestingEmail(false);
    }
  };

  // View invitation details
  const handleViewInvitation = async (invitation: CoParentInvitation) => {
    setSelectedInvitation(invitation);
    setInvitationDialogOpen(true);
  };

  useEffect(() => {
    loadAllInvitations();
    loadEmailLogs();
    loadSMTPConfig();
  }, []);

  const filteredInvitations = allInvitations.filter(inv => {
    if (invitationFilter === 'all') return true;
    return inv.status === invitationFilter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'warning';
      case 'accepted': return 'success';
      case 'rejected': return 'error';
      default: return 'default';
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5">
          Invitation & Email Management
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => {
              loadAllInvitations();
              loadEmailLogs();
            }}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<SettingsIcon />}
            onClick={() => setSmtpConfigDialogOpen(true)}
          >
            SMTP Settings
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Invitations Section */}
        <Grid item xs={12} lg={7}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  Co-Parent Invitations
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {['all', 'pending', 'accepted', 'rejected'].map((filter) => (
                    <Chip
                      key={filter}
                      label={filter.charAt(0).toUpperCase() + filter.slice(1)}
                      onClick={() => setInvitationFilter(filter as any)}
                      color={invitationFilter === filter ? 'primary' : 'default'}
                      size="small"
                    />
                  ))}
                </Box>
              </Box>

              <Divider sx={{ mb: 2 }} />

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                  <CircularProgress />
                </Box>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Sender</TableCell>
                        <TableCell>Recipient</TableCell>
                        <TableCell>Child</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Date</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredInvitations.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} align="center">
                            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                              No invitations found
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredInvitations.map((invitation) => (
                          <TableRow key={invitation.id}>
                            <TableCell>
                              <Typography variant="body2">
                                {invitation.senderName || invitation.senderEmail}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {invitation.senderEmail}
                              </Typography>
                            </TableCell>
                            <TableCell>{invitation.recipientEmail}</TableCell>
                            <TableCell>{invitation.childName}</TableCell>
                            <TableCell>
                              <Chip
                                label={invitation.status}
                                color={getStatusColor(invitation.status) as any}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>
                              <Typography variant="caption">
                                {new Date(invitation.createdAt).toLocaleDateString()}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Tooltip title="View Details">
                                <IconButton
                                  size="small"
                                  onClick={() => handleViewInvitation(invitation)}
                                >
                                  <VisibilityIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Email Logs Section */}
        <Grid item xs={12} lg={5}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  Email Logs
                </Typography>
                <Button
                  size="small"
                  startIcon={<TestTubeIcon />}
                  onClick={() => setEmailTestDialogOpen(true)}
                >
                  Test Email
                </Button>
              </Box>

              <Divider sx={{ mb: 2 }} />

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                  <CircularProgress />
                </Box>
              ) : (
                <Box sx={{ maxHeight: 600, overflow: 'auto' }}>
                  {emailLogs.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 2 }}>
                      No email logs found
                    </Typography>
                  ) : (
                    emailLogs.slice(0, 20).map((log) => (
                      <Paper key={log.id} sx={{ p: 2, mb: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="subtitle2">{log.type}</Typography>
                          <Chip
                            label={log.status}
                            color={log.status === 'sent' ? 'success' : 'default'}
                            size="small"
                          />
                        </Box>
                        <Typography variant="body2" color="text.secondary">
                          To: {log.to}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {log.subject}
                        </Typography>
                        {log.note && (
                          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                            Note: {log.note}
                          </Typography>
                        )}
                      </Paper>
                    ))
                  )}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Invitation Details Dialog */}
      <Dialog
        open={invitationDialogOpen}
        onClose={() => setInvitationDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Invitation Details</DialogTitle>
        <DialogContent>
          {selectedInvitation && (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">Sender</Typography>
                <Typography variant="body1">{selectedInvitation.senderName}</Typography>
                <Typography variant="body2" color="text.secondary">{selectedInvitation.senderEmail}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">Recipient</Typography>
                <Typography variant="body1">{selectedInvitation.recipientEmail}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">Child</Typography>
                <Typography variant="body1">{selectedInvitation.childName}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">Status</Typography>
                <Chip
                  label={selectedInvitation.status}
                  color={getStatusColor(selectedInvitation.status) as any}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">Created</Typography>
                <Typography variant="body2">
                  {new Date(selectedInvitation.createdAt).toLocaleString()}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">Updated</Typography>
                <Typography variant="body2">
                  {new Date(selectedInvitation.updatedAt).toLocaleString()}
                </Typography>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInvitationDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Email Test Dialog */}
      <Dialog
        open={emailTestDialogOpen}
        onClose={() => setEmailTestDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Test Email Configuration</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Test Email Address"
            type="email"
            value={testEmailAddress}
            onChange={(e) => setTestEmailAddress(e.target.value)}
            margin="normal"
            placeholder="Enter email address to test"
          />
          <Alert severity="info" sx={{ mt: 2 }}>
            This will send a test email to verify SMTP configuration is working correctly.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEmailTestDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleTestEmail}
            disabled={testingEmail || !testEmailAddress}
            startIcon={testingEmail ? <CircularProgress size={20} /> : <SendIcon />}
          >
            Send Test Email
          </Button>
        </DialogActions>
      </Dialog>

      {/* SMTP Configuration Dialog */}
      <Dialog
        open={smtpConfigDialogOpen}
        onClose={() => setSmtpConfigDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>SMTP Configuration</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            SMTP password should be configured via Firebase Functions config for security.
            Use: firebase functions:config:set smtp.pass="your-password"
          </Alert>
          
          <TextField
            fullWidth
            label="SMTP Host"
            value={smtpConfig.host}
            onChange={(e) => setSmtpConfig({ ...smtpConfig, host: e.target.value })}
            margin="normal"
            placeholder="smtp.gmail.com"
          />
          
          <TextField
            fullWidth
            label="SMTP Port"
            type="number"
            value={smtpConfig.port}
            onChange={(e) => setSmtpConfig({ ...smtpConfig, port: parseInt(e.target.value) })}
            margin="normal"
          />
          
          <TextField
            fullWidth
            label="SMTP User"
            value={smtpConfig.user}
            onChange={(e) => setSmtpConfig({ ...smtpConfig, user: e.target.value })}
            margin="normal"
            placeholder="your-email@gmail.com"
          />
          
          <TextField
            fullWidth
            label="SMTP Password (for reference only)"
            type="password"
            value={smtpPassword}
            onChange={(e) => setSmtpPassword(e.target.value)}
            margin="normal"
            placeholder="Configure via Firebase Functions config"
            disabled
          />
          
          <FormControlLabel
            control={
              <Switch
                checked={smtpConfig.secure}
                onChange={(e) => setSmtpConfig({ ...smtpConfig, secure: e.target.checked })}
              />
            }
            label="Use SSL/TLS"
            sx={{ mt: 2 }}
          />
          
          <FormControlLabel
            control={
              <Switch
                checked={smtpConfig.enabled}
                onChange={(e) => setSmtpConfig({ ...smtpConfig, enabled: e.target.checked })}
              />
            }
            label="Enable Email Sending"
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSmtpConfigDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={saveSMTPConfig}
            disabled={loading}
          >
            Save Configuration
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default InvitationAndEmailAdmin;
