import React, { useRef } from 'react';
import { Box, Chip, Container, Stack, Typography, alpha, useTheme } from '@mui/material';
import { CheckCircle as CheckCircleIcon } from '@mui/icons-material';
import { landingPalette } from './landingPalette';
import { motion, useInView, useReducedMotion, staggerContainer, fadeUp, slideInLeft, slideInRight, Variants } from '../../utils/motion';
import type { Theme } from '@mui/material';

// ─── Mock Panel Components ──────────────────────────────────────────────────

const CalendarPanel: React.FC = () => {
  const events = [
    { title: 'Soccer Practice', time: '9:00 AM', color: '#3B82F6', child: 'S' },
    { title: 'Piano Lesson', time: '2:00 PM', color: '#8B5CF6', child: 'E' },
    { title: 'Dance Class', time: '4:30 PM', color: '#EC4899', child: 'L' },
    { title: 'Swim Training', time: '6:00 PM', color: '#10B981', child: 'J' },
  ];

  return (
    <Box sx={{ background: 'rgba(30,41,59,0.9)', borderRadius: '20px', p: { xs: 2.5, md: 3 }, border: '1px solid rgba(255,255,255,0.1)' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 1 }}>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.65rem' }}>
          March 2026
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {events.map((event, i) => (
          <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1, borderRadius: '10px', background: 'rgba(255,255,255,0.05)' }}>
            <Box sx={{ width: 4, height: 36, borderRadius: '2px', backgroundColor: event.color, flexShrink: 0 }} />
            <Box sx={{ width: 24, height: 24, borderRadius: '50%', backgroundColor: event.color + '33', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: event.color }}>{event.child}</Typography>
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: '#E2E8F0', lineHeight: 1.2 }}>{event.title}</Typography>
              <Typography sx={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)' }}>{event.time}</Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

const CoParentPanel: React.FC = () => (
  <Box sx={{ background: '#1e293b', borderRadius: '20px', p: 2.5, minHeight: { xs: 220, md: 300 }, border: '1px solid rgba(255,255,255,0.1)' }}>
    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
      Co-Parent Sync
    </Typography>
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 2 }}>
      <Box sx={{ textAlign: 'center' }}>
        <Box sx={{ width: 48, height: 48, borderRadius: '50%', background: '#3B82F6', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 0.5 }}>
          <Typography sx={{ color: '#fff', fontWeight: 700 }}>A</Typography>
        </Box>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem' }}>Household 1</Typography>
      </Box>
      <Box sx={{ flex: 1, mx: 2, position: 'relative', height: 2 }}>
        <Box sx={{ height: 2, background: 'linear-gradient(90deg, #3B82F6, #10B981)', borderRadius: 1 }} />
        <Chip
          label="Synced"
          size="small"
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            backgroundColor: '#10B981',
            color: '#fff',
            fontSize: '0.6rem',
            height: 20,
          }}
        />
      </Box>
      <Box sx={{ textAlign: 'center' }}>
        <Box sx={{ width: 48, height: 48, borderRadius: '50%', background: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 0.5 }}>
          <Typography sx={{ color: '#fff', fontWeight: 700 }}>B</Typography>
        </Box>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem' }}>Household 2</Typography>
      </Box>
    </Box>
    <Box sx={{ mt: 2, background: alpha('#3B82F6', 0.15), border: `1px solid ${alpha('#3B82F6', 0.3)}`, borderRadius: '8px', p: 1.5 }}>
      <Typography variant="caption" sx={{ color: '#fff', fontSize: '0.75rem', fontWeight: 600 }}>Sophie — Soccer Saturday 10am</Typography>
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.7rem', display: 'block', mt: 0.25 }}>
        Both households updated
      </Typography>
    </Box>
    <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Box sx={{ background: 'rgba(59,130,246,0.3)', borderRadius: '12px 12px 4px 12px', px: 1.5, py: 0.75, maxWidth: '75%' }}>
          <Typography sx={{ fontSize: '0.7rem', color: '#E2E8F0' }}>Did you see Sophie's schedule?</Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
        <Box sx={{ background: 'rgba(255,255,255,0.1)', borderRadius: '12px 12px 12px 4px', px: 1.5, py: 0.75, maxWidth: '75%' }}>
          <Typography sx={{ fontSize: '0.7rem', color: '#E2E8F0' }}>Yes! Updated it already ✓</Typography>
        </Box>
      </Box>
      <Typography sx={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.35)', textAlign: 'center', mt: 0.5 }}>Synced 2 min ago</Typography>
    </Box>
  </Box>
);

const TaskPanel: React.FC = () => {
  const tasks = [
    { title: 'Pack sports bag', done: true, priority: '#10B981', due: 'Today' },
    { title: 'School permission slip', done: true, priority: '#F59E0B', due: 'Tomorrow' },
    { title: 'Book swimming lessons', done: false, priority: '#EF4444', due: 'Fri' },
    { title: 'Buy cleats (size 5)', done: false, priority: '#3B82F6', due: 'Next wk' },
  ];

  return (
    <Box sx={{ background: 'rgba(30,41,59,0.9)', borderRadius: '20px', p: { xs: 2.5, md: 3 }, border: '1px solid rgba(255,255,255,0.1)' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '0.65rem' }}>
          TASKS · TODAY
        </Typography>
        <Box sx={{ background: 'rgba(16,185,129,0.2)', borderRadius: '8px', px: 1, py: 0.25 }}>
          <Typography sx={{ fontSize: '0.65rem', color: '#10B981', fontWeight: 700 }}>3/4</Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        {tasks.map((task, i) => (
          <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1, borderRadius: '10px', background: task.done ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)' }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: task.priority, flexShrink: 0 }} />
            <Typography sx={{ flex: 1, fontSize: '0.75rem', color: task.done ? 'rgba(255,255,255,0.35)' : '#E2E8F0', textDecoration: task.done ? 'line-through' : 'none', lineHeight: 1.2 }}>{task.title}</Typography>
            <Box sx={{ background: 'rgba(255,255,255,0.08)', borderRadius: '6px', px: 0.75, py: 0.25, flexShrink: 0 }}>
              <Typography sx={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)' }}>{task.due}</Typography>
            </Box>
          </Box>
        ))}
      </Box>
      <Box sx={{ mt: 2 }}>
        <Box sx={{ height: 6, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
          <Box sx={{ height: '100%', width: '75%', borderRadius: 4, background: 'linear-gradient(90deg, #10B981, #3B82F6)' }} />
        </Box>
        <Typography sx={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.35)', mt: 0.5 }}>75% complete</Typography>
      </Box>
    </Box>
  );
};

// ─── Feature Showcase (Z-Pattern) ───────────────────────────────────────────

interface FeatureShowcaseProps {
  isDarkMode: boolean;
  language: string;
}

const FeatureShowcase: React.FC<FeatureShowcaseProps> = ({ isDarkMode, language }) => {
  const theme = useTheme();
  const textColor = isDarkMode ? '#fff' : landingPalette.charcoal;
  const bulletColor = isDarkMode ? 'rgba(255,255,255,0.8)' : '#374151';
  const prefersReducedMotion = useReducedMotion();

  const featureSections = [
    {
      eyebrow: language === 'zh' ? '家庭日历' : 'YOUR FAMILY CALENDAR',
      heading: language === 'zh' ? '一眼看清整周安排。' : 'See your whole week at a glance.',
      bullets: language === 'zh'
        ? ['月/周/日视图，支持拖放排程', '按孩子颜色编码，一目了然', '活动冲突在发生前自动预警']
        : ['Month, week, and day views with drag-and-drop', 'Colour-coded by child for instant recognition', 'Conflicts flagged before they happen'],
      panel: <CalendarPanel />,
      reverse: false,
      bg: isDarkMode ? landingPalette.sectionB.dark : landingPalette.sectionB.light,
    },
    {
      eyebrow: language === 'zh' ? '共同家长协作' : 'CO-PARENT COORDINATION',
      heading: language === 'zh' ? '两个家庭，一个共享真相。' : 'Both households, one shared truth.',
      bullets: language === 'zh'
        ? ['一封邮件即可邀请共同家长', '每次更新即时同步', '无需群聊，无版本冲突']
        : ['Invite your co-parent with one email', 'Every update syncs instantly', 'No group chats, no version conflicts'],
      panel: <CoParentPanel />,
      reverse: true,
      bg: isDarkMode ? landingPalette.sectionA.dark : landingPalette.sectionA.light,
    },
    {
      eyebrow: language === 'zh' ? '任务与日常' : 'TASKS & ROUTINES',
      heading: language === 'zh' ? '家务、作业、日常——全程追踪。' : 'Chores, homework, routines — all tracked.',
      bullets: language === 'zh'
        ? ['为每个孩子设置重复任务列表', '孩子完成后可自行打勾', '家长实时查看完成情况']
        : ['Repeating task lists per child', 'Kids check off as they go', 'Parents see completion in real time'],
      panel: <TaskPanel />,
      reverse: false,
      bg: isDarkMode ? landingPalette.sectionB.dark : landingPalette.sectionB.light,
    },
  ];

  return (
    <Box id="features">
      {featureSections.map((section, idx) => {
        const textVariants = section.reverse ? slideInRight : slideInLeft;
        const panelVariants = section.reverse ? slideInLeft : slideInRight;

        return (
          <FeatureSectionRow
            key={idx}
            section={section}
            textVariants={textVariants}
            panelVariants={panelVariants}
            textColor={textColor}
            bulletColor={bulletColor}
            theme={theme}
            prefersReducedMotion={prefersReducedMotion}
          />
        );
      })}
    </Box>
  );
};

// Extracted to use hooks (useRef/useInView) per section
interface FeatureSectionRowProps {
  section: {
    eyebrow: string;
    heading: string;
    bullets: string[];
    panel: React.ReactNode;
    reverse: boolean;
    bg: string;
  };
  textVariants: Variants;
  panelVariants: Variants;
  textColor: string;
  bulletColor: string;
  theme: Theme;
  prefersReducedMotion: boolean | null;
}

const FeatureSectionRow: React.FC<FeatureSectionRowProps> = ({
  section,
  textVariants,
  panelVariants,
  textColor,
  bulletColor,
  theme,
  prefersReducedMotion,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });

  return (
    <Box ref={ref} sx={{ backgroundColor: section.bg, py: { xs: 8, md: 10 } }}>
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: section.reverse ? 'row-reverse' : 'row' },
            alignItems: 'center',
            gap: { xs: 5, md: 8 },
          }}
        >
          {/* Text block */}
          <motion.div
            variants={textVariants}
            initial={prefersReducedMotion ? 'visible' : 'hidden'}
            animate={isInView ? 'visible' : 'hidden'}
            style={{ flex: 1 }}
          >
            <Typography
              variant="overline"
              sx={{
                color: theme.palette.primary.main,
                fontWeight: 700,
                letterSpacing: '0.1em',
                fontSize: '0.7rem',
                display: 'block',
                mb: 1.5,
              }}
            >
              {section.eyebrow}
            </Typography>

            <Typography
              variant="h3"
              sx={{
                fontWeight: 700,
                mb: 3,
                color: textColor,
                fontSize: { xs: '1.6rem', md: '2rem' },
              }}
            >
              {section.heading}
            </Typography>

            <motion.div
              variants={staggerContainer(0.08)}
              initial={prefersReducedMotion ? 'visible' : 'hidden'}
              animate={isInView ? 'visible' : 'hidden'}
            >
              <Stack spacing={1.5}>
                {section.bullets.map((bullet, bi) => (
                  <motion.div key={bi} variants={fadeUp}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                      <CheckCircleIcon sx={{ color: theme.palette.primary.main, fontSize: 20, mt: 0.15, flexShrink: 0 }} />
                      <Typography variant="body1" sx={{ color: bulletColor }}>
                        {bullet}
                      </Typography>
                    </Box>
                  </motion.div>
                ))}
              </Stack>
            </motion.div>
          </motion.div>

          {/* Panel block */}
          <motion.div
            variants={panelVariants}
            initial={prefersReducedMotion ? 'visible' : 'hidden'}
            animate={isInView ? 'visible' : 'hidden'}
            style={{ flex: 1, maxWidth: 460, width: '100%' }}
          >
            <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: '20px' }}>
              <Box sx={{ position: 'relative', zIndex: 1 }}>
                {section.panel}
              </Box>
            </Box>
          </motion.div>
        </Box>
      </Container>
    </Box>
  );
};

export default FeatureShowcase;
