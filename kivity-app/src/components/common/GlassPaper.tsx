import React from 'react';
import { Paper, PaperProps, useTheme } from '@mui/material';
import { glassmorphismStyles } from '../../styles/glassmorphism';

type GlassVariant = 'primary' | 'secondary' | 'subtle' | 'card' | 'hero' | 'interactive' | 'navigation';

interface GlassPaperProps extends Omit<PaperProps, 'variant'> {
  glassVariant?: GlassVariant;
}

/**
 * GlassPaper — theme-aware Paper wrapper that applies glassmorphism styles.
 * Reads palette.mode internally so callers don't need isDarkMode ternaries.
 *
 * Usage:
 *   <GlassPaper glassVariant="primary">...</GlassPaper>
 *   <GlassPaper glassVariant="card" sx={{ p: 2 }}>...</GlassPaper>
 */
const GlassPaper: React.FC<GlassPaperProps> = ({ glassVariant = 'primary', sx, children, ...rest }) => {
  const theme = useTheme();
  const glassStyle = glassmorphismStyles[glassVariant](theme);

  return (
    <Paper
      elevation={0}
      sx={[glassStyle, ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}
      {...rest}
    >
      {children}
    </Paper>
  );
};

export default GlassPaper;
