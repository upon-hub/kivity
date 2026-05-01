import React from 'react';
import {
  SwipeableDrawer,
  Box,
  useTheme,
  useMediaQuery,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';

interface BottomSheetProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  /** Max height fraction on mobile (0-1). Default 0.9 */
  maxHeightFraction?: number;
  /** If true, renders as Dialog on desktop instead of bottom sheet */
  desktopDialog?: boolean;
  /** Dialog maxWidth for desktop mode. Default 'sm' */
  dialogMaxWidth?: 'xs' | 'sm' | 'md' | 'lg';
}

const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onOpen,
  onClose,
  title,
  children,
  maxHeightFraction = 0.9,
  desktopDialog = true,
  dialogMaxWidth = 'sm',
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isDark = theme.palette.mode === 'dark';

  /* ---- Desktop: standard MUI Dialog ---- */
  if (!isMobile && desktopDialog) {
    return (
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth={dialogMaxWidth}
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '16px',
            maxHeight: '85vh',
          },
        }}
      >
        {title && (
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
            <Typography variant="h6" fontWeight={700}>{title}</Typography>
            <IconButton onClick={onClose} size="small" edge="end">
              <CloseIcon />
            </IconButton>
          </DialogTitle>
        )}
        <DialogContent sx={{ pt: title ? 1 : 2 }}>
          {children}
        </DialogContent>
      </Dialog>
    );
  }

  /* ---- Mobile: Bottom sheet via SwipeableDrawer ---- */
  return (
    <SwipeableDrawer
      anchor="bottom"
      open={open}
      onOpen={onOpen}
      onClose={onClose}
      disableSwipeToOpen
      ModalProps={{ keepMounted: false }}
      PaperProps={{
        sx: {
          borderTopLeftRadius: '20px',
          borderTopRightRadius: '20px',
          maxHeight: `${maxHeightFraction * 100}vh`,
          bgcolor: isDark ? '#1e293b' : '#fff',
          pb: 'env(safe-area-inset-bottom)',
        },
      }}
    >
      {/* Drag handle */}
      <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1.5, pb: 0.5 }}>
        <Box
          sx={{
            width: 40,
            height: 5,
            borderRadius: 3,
            bgcolor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)',
          }}
        />
      </Box>

      {/* Title bar */}
      {title && (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, pb: 1 }}>
          <Typography variant="subtitle1" fontWeight={700}>{title}</Typography>
          <IconButton onClick={onClose} size="small" edge="end">
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
      )}

      {/* Content */}
      <Box sx={{ px: 2, pb: 2, overflowY: 'auto', flex: 1 }}>
        {children}
      </Box>
    </SwipeableDrawer>
  );
};

export default BottomSheet;
