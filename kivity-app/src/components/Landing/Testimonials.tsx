import React from 'react';
import { Box, Card, CardContent, Container, Typography, Avatar } from '@mui/material';
import { Star as StarIcon } from '@mui/icons-material';
import { landingPalette } from './landingPalette';
import { MotionSection, motion, staggerContainer, fadeUp } from '../../utils/motion';

interface TestimonialsProps {
  isDarkMode: boolean;
  language: string;
}

const Testimonials: React.FC<TestimonialsProps> = ({ isDarkMode, language }) => {
  const textColor = isDarkMode ? '#fff' : landingPalette.charcoal;
  const subColor = isDarkMode ? 'rgba(255,255,255,0.6)' : landingPalette.charcoalSecondary;

  const testimonials = [
    {
      quote: language === 'zh'
        ? '\u201c终于不再问「你收到我的消息了吗」——我们现在看的是同一个日历。\u201d'
        : '"Finally stopped the \u201cdid you get my message?\u201d loop with my ex. We both see the same calendar now."',
      author: 'Sarah M.',
      role: language === 'zh' ? '两个孩子的妈妈，共同抚养中' : 'Mum of 2, co-parenting',
      location: language === 'zh' ? '奥克兰' : 'Auckland',
      avatarSrc: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=128&h=128&fit=crop&crop=face',
      avatarInitial: 'S',
    },
    {
      quote: language === 'zh'
        ? '\u201c颜色编码太好用了。一眼就能看出是哪个孩子的活动。\u201d'
        : '"Colour-coded kids was a game-changer. I know at a glance whose activity is whose."',
      author: 'James T.',
      role: language === 'zh' ? '单亲爸爸，三个孩子' : 'Solo dad of 3',
      location: language === 'zh' ? '惠灵顿' : 'Wellington',
      avatarSrc: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=128&h=128&fit=crop&crop=face',
      avatarInitial: 'J',
    },
    {
      quote: language === 'zh'
        ? '\u201c每天都在用，只需一次性付款。这是我花过最值的$19.99。\u201d'
        : '"One-time payment for something I use every day. Best $19.99 I\u2019ve ever spent."',
      author: 'Priya K.',
      role: language === 'zh' ? '和前任共同抚养女儿' : 'Co-parenting with her ex',
      location: language === 'zh' ? '悉尼' : 'Sydney',
      avatarSrc: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=128&h=128&fit=crop&crop=face',
      avatarInitial: 'P',
    },
  ];

  return (
    <Box sx={{ backgroundColor: isDarkMode ? landingPalette.sectionA.dark : landingPalette.sectionA.light, py: { xs: 8, md: 10 } }}>
      <Container maxWidth="lg">
        <MotionSection>
          <Typography
            variant="h2"
            sx={{ textAlign: 'center', fontWeight: 700, mb: 1, color: textColor }}
          >
            {language === 'zh' ? '家长们怎么说' : 'What parents are saying'}
          </Typography>
          <Typography
            variant="body1"
            sx={{ textAlign: 'center', color: subColor, mb: 5 }}
          >
            {language === 'zh' ? '来自真实家庭的真实反馈。' : 'Real feedback from real families.'}
          </Typography>
        </MotionSection>

        <MotionSection variants={staggerContainer(0.1)}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
              gap: 3,
            }}
          >
            {testimonials.map((testimonial, i) => (
              <motion.div key={i} variants={fadeUp}>
                <Card sx={{ p: 0, height: '100%' }}>
                  <CardContent sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <Box sx={{ display: 'flex', mb: 1.5 }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <StarIcon key={s} sx={{ color: '#FBBF24', fontSize: 16 }} />
                      ))}
                    </Box>
                    <Typography
                      variant="body2"
                      sx={{
                        color: isDarkMode ? 'rgba(255,255,255,0.85)' : '#374151',
                        fontStyle: 'italic',
                        lineHeight: 1.6,
                        mb: 2,
                        flex: 1,
                      }}
                    >
                      {testimonial.quote}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Avatar
                        src={testimonial.avatarSrc}
                        sx={{ width: 48, height: 48 }}
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      >
                        {testimonial.avatarInitial}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: isDarkMode ? '#fff' : landingPalette.charcoal, lineHeight: 1.3 }}>
                          {testimonial.author}
                        </Typography>
                        <Typography variant="caption" sx={{ color: subColor, lineHeight: 1.3, display: 'block' }}>
                          {testimonial.role} · {testimonial.location}
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </Box>
        </MotionSection>
      </Container>
    </Box>
  );
};

export default Testimonials;
