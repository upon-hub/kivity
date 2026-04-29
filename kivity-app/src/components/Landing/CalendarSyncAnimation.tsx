import React from 'react';
import { Box, Typography } from '@mui/material';
import { CheckCircle as CheckCircleIcon } from '@mui/icons-material';

// CSS keyframe animation for the calendar sync micro-interaction.
// Shows an event syncing from Mum's side to Dad's side with a green check.
// 8s total loop: 0-2s appear left, 2-4s sync arrow, 4-6s appear right + check, 6-8s pause.

const keyframes = `
@keyframes slideFadeInLeft {
  0%, 100% { opacity: 0; transform: translateX(-12px); }
  12% { opacity: 1; transform: translateX(0); }
  75% { opacity: 1; transform: translateX(0); }
  87% { opacity: 0; transform: translateX(0); }
}

@keyframes syncArrow {
  0%, 20% { opacity: 0; width: 0%; }
  30% { opacity: 1; width: 0%; }
  55% { opacity: 1; width: 100%; }
  75% { opacity: 1; width: 100%; }
  87% { opacity: 0; width: 100%; }
  100% { opacity: 0; width: 0%; }
}

@keyframes slideFadeInRight {
  0%, 45% { opacity: 0; transform: translateX(12px); }
  57% { opacity: 1; transform: translateX(0); }
  75% { opacity: 1; transform: translateX(0); }
  87% { opacity: 0; transform: translateX(0); }
  100% { opacity: 0; transform: translateX(12px); }
}

@keyframes checkPop {
  0%, 50% { opacity: 0; transform: scale(0); }
  60% { opacity: 1; transform: scale(1.2); }
  65% { opacity: 1; transform: scale(1); }
  75% { opacity: 1; transform: scale(1); }
  87% { opacity: 0; transform: scale(1); }
  100% { opacity: 0; transform: scale(0); }
}
`;

const CalendarSyncAnimation: React.FC = () => (
  <Box sx={{ p: { xs: 2, md: 2.5 }, position: 'relative', minHeight: { xs: 200, md: 240 } }}>
    <style>{keyframes}</style>

    {/* Header */}
    <Typography
      sx={{
        fontSize: '0.6rem',
        fontWeight: 700,
        letterSpacing: '0.1em',
        textTransform: 'uppercase',
        color: 'rgba(255,255,255,0.45)',
        mb: 2,
      }}
    >
      Live Sync
    </Typography>

    {/* Two sides */}
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
      {/* Mum's side */}
      <Box sx={{ flex: 1 }}>
        <Typography sx={{ fontSize: '0.6rem', fontWeight: 600, color: '#EC4899', mb: 1, textAlign: 'center' }}>
          Mum
        </Typography>
        <Box
          sx={{
            background: 'rgba(236,72,153,0.15)',
            border: '1px solid rgba(236,72,153,0.25)',
            borderRadius: '10px',
            p: 1.25,
            animation: 'slideFadeInLeft 8s ease-in-out infinite',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
            <Box sx={{ width: 4, height: 20, borderRadius: 1, background: '#EC4899', flexShrink: 0 }} />
            <Box>
              <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#E2E8F0', lineHeight: 1.2 }}>
                Soccer Practice
              </Typography>
              <Typography sx={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.4)' }}>
                Sat 10:00 AM
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Sync arrow in the middle */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pt: 3,
          minWidth: 40,
        }}
      >
        <Box sx={{ position: 'relative', width: '100%', height: 2 }}>
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              height: 2,
              background: 'linear-gradient(90deg, #EC4899, #10B981)',
              borderRadius: 1,
              animation: 'syncArrow 8s ease-in-out infinite',
            }}
          />
        </Box>
        <CheckCircleIcon
          sx={{
            fontSize: 16,
            color: '#10B981',
            mt: 0.75,
            animation: 'checkPop 8s ease-in-out infinite',
          }}
        />
      </Box>

      {/* Dad's side */}
      <Box sx={{ flex: 1 }}>
        <Typography sx={{ fontSize: '0.6rem', fontWeight: 600, color: '#3B82F6', mb: 1, textAlign: 'center' }}>
          Dad
        </Typography>
        <Box
          sx={{
            background: 'rgba(59,130,246,0.15)',
            border: '1px solid rgba(59,130,246,0.25)',
            borderRadius: '10px',
            p: 1.25,
            animation: 'slideFadeInRight 8s ease-in-out infinite',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5 }}>
            <Box sx={{ width: 4, height: 20, borderRadius: 1, background: '#3B82F6', flexShrink: 0 }} />
            <Box>
              <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: '#E2E8F0', lineHeight: 1.2 }}>
                Soccer Practice
              </Typography>
              <Typography sx={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.4)' }}>
                Sat 10:00 AM
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>

    {/* Synced label */}
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        mt: 2,
      }}
    >
      <Box
        sx={{
          background: 'rgba(16,185,129,0.15)',
          border: '1px solid rgba(16,185,129,0.3)',
          borderRadius: '12px',
          px: 1.5,
          py: 0.4,
          animation: 'checkPop 8s ease-in-out infinite',
        }}
      >
        <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: '#10B981' }}>
          Synced
        </Typography>
      </Box>
    </Box>
  </Box>
);

export default CalendarSyncAnimation;
