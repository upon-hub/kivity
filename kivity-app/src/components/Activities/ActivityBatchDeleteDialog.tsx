import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  useTheme
} from '@mui/material';

interface ActivityBatchDeleteDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  count: number;
}

const ActivityBatchDeleteDialog: React.FC<ActivityBatchDeleteDialogProps> = ({
  open,
  onClose,
  onConfirm,
  count
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          borderRadius: '16px',
          backgroundColor: isDarkMode ? '#1E1E1E' : '#ffffff',
          backgroundImage: 'none',
          minWidth: { xs: '90%', sm: '400px' }
        }
      }}
    >
      <DialogTitle sx={{ fontWeight: 600, color: theme.palette.text.primary }}>
        Delete {count} {count === 1 ? 'Activity' : 'Activities'}?
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          This will permanently delete {count} {count === 1 ? 'activity' : 'activities'}. This cannot be undone.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button
          onClick={onClose}
          sx={{ textTransform: 'none', color: theme.palette.text.secondary }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={onConfirm}
          sx={{
            background: 'linear-gradient(45deg, #EF4444 30%, #DC2626 90%)',
            borderRadius: '10px',
            textTransform: 'none',
            fontWeight: 500
          }}
        >
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ActivityBatchDeleteDialog;
