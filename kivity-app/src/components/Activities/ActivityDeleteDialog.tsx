import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  alpha
} from '@mui/material';

interface ActivityDeleteDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const ActivityDeleteDialog: React.FC<ActivityDeleteDialogProps> = ({ open, onClose, onConfirm }) => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      PaperProps={{
        style: {
          backgroundColor: '#121212',
          borderRadius: '16px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        }
      }}
    >
      <DialogTitle sx={{
        color: '#FFFFFF',
        fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
        fontWeight: 600,
      }}>
        Confirm Activity Deletion
      </DialogTitle>
      <DialogContent>
        <Typography sx={{
          color: '#9CA3AF',
          fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
        }}>
          Are you sure you want to delete this activity? This action cannot be undone.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button
          onClick={onClose}
          sx={{
            color: '#9CA3AF',
            textTransform: 'none',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            '&:hover': {
              backgroundColor: alpha('#FFFFFF', 0.05),
            }
          }}
        >
          Cancel
        </Button>
        <Button
          onClick={onConfirm}
          autoFocus
          sx={{
            background: 'linear-gradient(45deg, #F472B6 30%, #FBBF24 90%)',
            color: '#FFFFFF',
            fontWeight: 500,
            textTransform: 'none',
            borderRadius: '10px',
            padding: '6px 16px',
            fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
            '&:hover': {
              boxShadow: '0 2px 8px rgba(244, 114, 182, 0.5)',
            }
          }}
        >
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ActivityDeleteDialog;
