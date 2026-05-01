import React from 'react';
import { Box, Typography, Button, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  onCta?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, subtitle, ctaLabel, onCta }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        py: { xs: 5, sm: 6 },
        px: 3,
        textAlign: 'center',
      }}
    >
      {/* Large icon in a tinted circle */}
      <Box
        sx={{
          width: 80,
          height: 80,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mb: 2.5,
          bgcolor: alpha(theme.palette.primary.main, isDark ? 0.12 : 0.08),
          color: alpha(theme.palette.primary.main, 0.6),
          fontSize: 40,
          lineHeight: 1,
          '& .MuiSvgIcon-root': { fontSize: 40 },
        }}
      >
        {icon}
      </Box>
      <Typography
        variant="h6"
        color="text.primary"
        sx={{ mb: 0.5, fontWeight: 700, fontSize: '1.05rem' }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mb: 2.5, maxWidth: 320, lineHeight: 1.5 }}
        >
          {subtitle}
        </Typography>
      )}
      {ctaLabel && onCta && (
        <Button
          variant="contained"
          size="medium"
          onClick={onCta}
          sx={{
            borderRadius: '10px',
            textTransform: 'none',
            fontWeight: 600,
            px: 3,
            py: 1,
            mt: subtitle ? 0 : 1,
          }}
        >
          {ctaLabel}
        </Button>
      )}
    </Box>
  );
};

export default EmptyState;
