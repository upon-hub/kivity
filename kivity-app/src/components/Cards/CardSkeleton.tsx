import React from 'react';
import { Card, CardContent, CardActions, Skeleton, Box } from '@mui/material';

interface CardSkeletonProps {
  compact?: boolean;
  count?: number;
}

export const ActivityCardSkeleton: React.FC<CardSkeletonProps> = ({ compact = false, count = 1 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx} sx={{ mb: compact ? 1 : 2 }}>
          <Box sx={{ height: 4, bgcolor: 'divider' }} />
          <CardContent sx={{ pt: 3, pb: compact ? 1.5 : 2, px: compact ? 1.5 : 2 }}>
            <Skeleton variant="text" width="60%" height={28} sx={{ mb: 1.5 }} />
            <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
              <Skeleton variant="circular" width={20} height={20} />
              <Skeleton variant="text" width="40%" height={20} />
            </Box>
            <Box sx={{ display: 'flex', gap: 2, mb: 1 }}>
              <Skeleton variant="text" width="30%" height={20} />
              <Skeleton variant="text" width="30%" height={20} />
            </Box>
            <Skeleton variant="text" width="50%" height={20} />
          </CardContent>
          <CardActions sx={{ px: compact ? 1.5 : 2, pb: compact ? 1 : 1.5 }}>
            <Skeleton variant="circular" width={32} height={32} />
            <Skeleton variant="circular" width={32} height={32} />
            <Skeleton variant="circular" width={32} height={32} />
          </CardActions>
        </Card>
      ))}
    </>
  );
};

export const ChildCardSkeleton: React.FC<CardSkeletonProps> = ({ compact = false, count = 1 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx} sx={{ mb: compact ? 1 : 2 }}>
          <Box sx={{ height: 4, bgcolor: 'divider' }} />
          <CardContent sx={{ pt: 3, pb: compact ? 1.5 : 2, px: compact ? 1.5 : 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Skeleton variant="circular" width={compact ? 48 : 64} height={compact ? 48 : 64} />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant="text" width="60%" height={32} sx={{ mb: 1 }} />
                <Skeleton variant="text" width="40%" height={20} />
              </Box>
            </Box>
            <Skeleton variant="text" width="80%" height={20} sx={{ mb: 1 }} />
            <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
              <Skeleton variant="rectangular" width={60} height={24} sx={{ borderRadius: 1 }} />
              <Skeleton variant="rectangular" width={60} height={24} sx={{ borderRadius: 1 }} />
            </Box>
          </CardContent>
          <CardActions sx={{ px: compact ? 1.5 : 2, pb: compact ? 1 : 1.5 }}>
            <Skeleton variant="circular" width={32} height={32} />
            <Skeleton variant="circular" width={32} height={32} />
          </CardActions>
        </Card>
      ))}
    </>
  );
};
