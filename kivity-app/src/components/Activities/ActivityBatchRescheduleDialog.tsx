import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  TextField,
  useTheme
} from '@mui/material';
import { DateRange as DateRangeIcon } from '@mui/icons-material';

interface ActivityBatchRescheduleDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
  date: string;
  onDateChange: (date: string) => void;
  count: number;
}

const ActivityBatchRescheduleDialog: React.FC<ActivityBatchRescheduleDialogProps> = ({
  open,
  onClose,
  onConfirm,
  loading,
  date,
  onDateChange,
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
      <DialogTitle sx={{
        fontWeight: 600,
        fontSize: '1.25rem',
        color: theme.palette.text.primary
      }}>
        Reschedule {count} Activities
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Select a new date for the selected activities. This will update all {count} activities.
        </Typography>
        <TextField
          fullWidth
          type="date"
          label="New Date"
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
          InputLabelProps={{ shrink: true }}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: '12px',
            }
          }}
        />
      </DialogContent>
      <DialogActions sx={{ p: 3, gap: 1 }}>
        <Button
          onClick={onClose}
          sx={{
            textTransform: 'none',
            color: theme.palette.text.secondary
          }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={onConfirm}
          disabled={loading}
          startIcon={<DateRangeIcon />}
          sx={{
            background: 'linear-gradient(45deg, #06B6D4 30%, #3B82F6 90%)',
            borderRadius: '10px',
            textTransform: 'none',
            fontWeight: 500
          }}
        >
          {loading ? 'Rescheduling...' : 'Reschedule'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ActivityBatchRescheduleDialog;
