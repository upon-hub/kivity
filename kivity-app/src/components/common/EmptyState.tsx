import React from 'react';
import { Box, Typography, Button } from '@mui/material';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  onCta?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, subtitle, ctaLabel, onCta }) => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        py: 6,
        px: 3,
        textAlign: 'center',
      }}
    >
      <Box sx={{ fontSize: 64, color: 'text.disabled', mb: 2, lineHeight: 1 }}>
        {icon}
      </Box>
      <Typography variant="h6" color="text.primary" sx={{ mb: 0.5, fontWeight: 600 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {subtitle}
        </Typography>
      )}
      {ctaLabel && onCta && (
        <Button
          variant="outlined"
          size="small"
          onClick={onCta}
          sx={{ borderRadius: '8px', textTransform: 'none', mt: subtitle ? 0 : 1 }}
        >
          {ctaLabel}
        </Button>
      )}
    </Box>
  );
};

export default EmptyState;
