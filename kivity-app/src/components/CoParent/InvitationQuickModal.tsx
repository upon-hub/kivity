import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  Stack,
  Divider,
  CircularProgress,
} from '@mui/material';
import { acceptInvitation, declineInvitation } from '../../services/coParentService';

interface InvitationQuickModalProps {
  open: boolean;
  onClose: () => void;
  invitations: any[];
  onAccepted: (childName?: string) => void;
}

const InvitationQuickModal: React.FC<InvitationQuickModalProps> = ({
  open,
  onClose,
  invitations,
  onAccepted,
}) => {
  const [processingId, setProcessingId] = useState<string | null>(null);

  const handleAccept = async (inv: any) => {
    setProcessingId(inv.id);
    try {
      await acceptInvitation(inv.id, inv.recipientUserId || '');
      onAccepted(inv.childName as string | undefined);
    } catch (error) {
      console.error('Failed to accept invitation:', error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleDecline = async (inv: any) => {
    setProcessingId(inv.id);
    try {
      await declineInvitation(inv.id);
      onClose();
    } catch (error) {
      console.error('Failed to decline invitation:', error);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '16px' } }}>
      <DialogTitle sx={{ fontWeight: 700 }}>
        Co-Parent Invitation{invitations.length > 1 ? 's' : ''}
      </DialogTitle>
      <DialogContent dividers sx={{ p: 0 }}>
        {invitations.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">No pending invitations.</Typography>
          </Box>
        ) : (
          <Stack divider={<Divider />}>
            {invitations.map((inv) => (
              <Box key={inv.id} sx={{ p: 2.5 }}>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>
                  {inv.senderName || inv.senderEmail || 'Someone'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  wants to co-parent with you
                  {inv.sharedChildren?.length > 0 && ` (${inv.sharedChildren.length} shared ${inv.sharedChildren.length === 1 ? 'child' : 'children'})`}.
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="contained"
                    size="small"
                    disabled={processingId === inv.id}
                    onClick={() => handleAccept(inv)}
                    sx={{
                      borderRadius: '8px',
                      textTransform: 'none',
                      background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
                    }}
                  >
                    {processingId === inv.id ? <CircularProgress size={16} color="inherit" /> : 'Accept'}
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    color="inherit"
                    disabled={processingId === inv.id}
                    onClick={() => handleDecline(inv)}
                    sx={{ borderRadius: '8px', textTransform: 'none' }}
                  >
                    Decline
                  </Button>
                </Stack>
              </Box>
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 2, py: 1.5 }}>
        <Button onClick={onClose} sx={{ textTransform: 'none' }}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default InvitationQuickModal;
