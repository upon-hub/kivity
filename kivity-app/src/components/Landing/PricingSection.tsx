import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Stack,
  Typography,
  useTheme,
} from '@mui/material';
import { CheckCircle as CheckCircleIcon } from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import { landingPalette } from './landingPalette';
import { MotionSection, motion, staggerContainer, fadeUp } from '../../utils/motion';

interface PricingSectionProps {
  isDarkMode: boolean;
  language: string;
}

const PricingSection: React.FC<PricingSectionProps> = ({ isDarkMode, language }) => {
  const theme = useTheme();
  const textColor = isDarkMode ? '#fff' : landingPalette.charcoal;
  const subColor = isDarkMode ? 'rgba(255,255,255,0.6)' : landingPalette.charcoalSecondary;

  const pricingTiers = [
    {
      name: language === 'zh' ? '入门版' : 'Starter',
      price: language === 'zh' ? '免费' : 'Free',
      period: '',
      features: language === 'zh'
        ? ['最多2名孩子', '完整日历功能', '冲突检测', 'PDF导出']
        : ['Up to 2 children', 'Full calendar', 'Conflict detection', 'PDF export'],
      cta: language === 'zh' ? '免费开始' : 'Get Started Free',
      path: '/register',
      highlight: false,
      chipLabel: null as string | null,
    },
    {
      name: language === 'zh' ? '家庭版' : 'Family',
      price: '$6.99',
      period: language === 'zh' ? 'NZD / 年' : 'NZD / year',
      features: language === 'zh'
        ? ['无限孩子数量', '共同家长同步', '共享活动', '优先支持']
        : ['Unlimited children', 'Co-parent sync', 'Shared activities', 'Priority support'],
      cta: language === 'zh' ? '立即订阅' : 'Subscribe',
      path: '/premium-upgrade',
      highlight: false,
      chipLabel: language === 'zh' ? '最受欢迎' : 'MOST POPULAR',
    },
    {
      name: language === 'zh' ? '家庭增强版' : 'Family+',
      price: '$19.99',
      period: language === 'zh' ? 'NZD 一次性' : 'NZD one-time',
      features: language === 'zh'
        ? ['包含所有家庭版功能', '任务与家务追踪', '购物清单', '家庭消息', '终身使用']
        : ['Everything in Family', 'Tasks & chores tracking', 'Grocery list', 'Family messaging', 'Lifetime access'],
      cta: language === 'zh' ? '一次购买' : 'Buy Once',
      path: '/premium-upgrade',
      highlight: true,
      chipLabel: language === 'zh' ? '最超值' : 'BEST VALUE',
    },
  ];

  return (
    <Box
      id="pricing"
      sx={{ backgroundColor: isDarkMode ? landingPalette.sectionA.dark : landingPalette.sectionA.light, py: { xs: 8, md: 10 } }}
    >
      <Container maxWidth="lg">
        <MotionSection>
          <Typography
            variant="h2"
            sx={{ textAlign: 'center', fontWeight: 700, mb: 1, color: textColor }}
          >
            {language === 'zh' ? '简单透明的定价' : 'Simple, transparent pricing'}
          </Typography>
          <Typography
            variant="body1"
            sx={{ textAlign: 'center', color: subColor, mb: 4 }}
          >
            {language === 'zh' ? '从免费开始，按需升级。' : 'Start free. Upgrade when you need more.'}
          </Typography>
        </MotionSection>

        <MotionSection variants={staggerContainer(0.1)}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
              gap: 3,
              alignItems: 'stretch',
            }}
          >
            {pricingTiers.map((tier, i) => (
              <motion.div key={i} variants={fadeUp}>
                <Box
                  sx={{
                    position: 'relative',
                    transform: tier.highlight ? { md: 'scale(1.02)' } : 'none',
                    height: '100%',
                  }}
                >
                  {tier.chipLabel && (
                    <Chip
                      label={tier.chipLabel}
                      size="small"
                      sx={{
                        position: 'absolute',
                        top: -12,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        zIndex: 1,
                        backgroundColor: tier.highlight ? landingPalette.coral : theme.palette.primary.main,
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: '0.65rem',
                        letterSpacing: '0.05em',
                      }}
                    />
                  )}
                  <Card
                    sx={{
                      height: '100%',
                      border: tier.highlight
                        ? `2px solid ${landingPalette.coral}`
                        : undefined,
                      boxShadow: tier.highlight
                        ? `0 8px 32px rgba(232,99,74,0.2)`
                        : undefined,
                    }}
                  >
                    <CardContent sx={{ p: '24px !important' }}>
                      <Typography variant="h5" sx={{ fontWeight: 700, mb: 1, color: textColor }}>
                        {tier.name}
                      </Typography>

                      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, mb: 0.5 }}>
                        <Typography
                          sx={{
                            fontSize: '2.25rem',
                            fontWeight: 700,
                            color: tier.highlight ? landingPalette.coral : textColor,
                          }}
                        >
                          {tier.price}
                        </Typography>
                        {tier.period && (
                          <Typography variant="caption" sx={{ color: subColor }}>
                            {tier.period}
                          </Typography>
                        )}
                      </Box>

                      {/* Anchor pricing for Family+ */}
                      {tier.highlight && (
                        <Box sx={{ mb: 1 }}>
                          <Typography
                            variant="caption"
                            sx={{
                              color: isDarkMode ? 'rgba(255,255,255,0.4)' : '#94a3b8',
                              textDecoration: 'line-through',
                              display: 'block',
                              fontSize: '0.75rem',
                            }}
                          >
                            {language === 'zh' ? '同类应用：$9.99/月' : 'Comparable apps: $9.99/mo'}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{
                              color: landingPalette.coral,
                              fontWeight: 600,
                              fontSize: '0.75rem',
                            }}
                          >
                            {language === 'zh' ? 'Kivity：$19.99 一次付清，终身使用' : 'Kivity: $19.99 once, forever'}
                          </Typography>
                        </Box>
                      )}

                      <Divider sx={{ my: 2 }} />

                      <Stack spacing={1.25} sx={{ mb: 3 }}>
                        {tier.features.map((f, fi) => (
                          <Box key={fi} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <CheckCircleIcon sx={{ color: theme.palette.success.main, fontSize: 18, flexShrink: 0 }} />
                            <Typography variant="body2" sx={{ color: isDarkMode ? 'rgba(255,255,255,0.8)' : '#374151' }}>
                              {f}
                            </Typography>
                          </Box>
                        ))}
                      </Stack>

                      <Button
                        variant={tier.highlight ? 'contained' : 'outlined'}
                        fullWidth
                        component={RouterLink}
                        to={tier.path}
                        sx={{
                          fontWeight: 600,
                          ...(tier.highlight
                            ? {
                                background: landingPalette.coral,
                                '&:hover': { background: landingPalette.coralHover },
                              }
                            : {}),
                        }}
                      >
                        {tier.cta}
                      </Button>
                    </CardContent>
                  </Card>
                </Box>
              </motion.div>
            ))}
          </Box>
        </MotionSection>
      </Container>
    </Box>
  );
};

export default PricingSection;
