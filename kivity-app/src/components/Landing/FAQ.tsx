import React from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Container,
  Typography,
} from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { landingPalette } from './landingPalette';
import { MotionSection, motion, staggerContainer, fadeUp } from '../../utils/motion';

interface FAQItem {
  question: { en: string; zh: string };
  answer: { en: string; zh: string };
}

const faqItems: FAQItem[] = [
  {
    question: {
      en: 'Is my family\'s data safe?',
      zh: '我的家庭数据安全吗？',
    },
    answer: {
      en: 'Your data is encrypted in transit (HTTPS) and protected by row-level security in the database (Supabase/PostgreSQL), so each family can only access its own records. Your data is never shared, sold, or used for advertising.',
      zh: '您的数据在传输过程中全程加密（HTTPS），数据库（Supabase/PostgreSQL）启用行级安全策略，每个家庭只能访问自己的记录。您的数据绝不会被分享、出售或用于广告。',
    },
  },
  {
    question: {
      en: 'What if my co-parent doesn\'t want to use it?',
      zh: '如果共同家长不想使用怎么办？',
    },
    answer: {
      en: 'Kivity works great as a solo parent too. You can manage your own schedule for free. If your co-parent changes their mind later, just send them an invite — they\'ll see everything instantly.',
      zh: 'Kivity 作为单亲工具同样好用。您可以免费管理自己的日程。如果共同家长之后改变主意，只需发送邀请——他们会立即看到所有内容。',
    },
  },
  {
    question: {
      en: 'Can I use Kivity with more than one co-parent?',
      zh: '我能和多个共同家长一起使用吗？',
    },
    answer: {
      en: 'Yes. Kivity supports blended families. You can invite multiple co-parents and manage different children with different households, all from one account.',
      zh: '可以。Kivity 支持重组家庭。您可以邀请多个共同家长，从一个账户管理不同家庭的不同孩子。',
    },
  },
  {
    question: {
      en: 'What happens if I cancel or stop using it?',
      zh: '如果我取消或停止使用会怎样？',
    },
    answer: {
      en: 'The free tier is free forever — no pressure. If you purchased the one-time Family+ plan, you have lifetime access. There are no recurring charges to cancel.',
      zh: '免费版永久免费——没有压力。如果您购买了一次性的 Family+ 计划，您将拥有终身使用权。没有需要取消的定期扣款。',
    },
  },
  {
    question: {
      en: 'Does it work on iPhone, Android, and desktop?',
      zh: '支持 iPhone、Android 和桌面设备吗？',
    },
    answer: {
      en: 'Yes. Kivity works on any device with a browser — iPhone, Android, tablet, laptop, desktop — and can be installed to your home screen as a PWA. Your account syncs across all devices.',
      zh: '是的。Kivity 可在任何有浏览器的设备上使用——iPhone、Android、平板、笔记本、台式机——还可以作为 PWA 安装到主屏幕。您的账户在所有设备间同步。',
    },
  },
  {
    question: {
      en: 'How is this different from a shared Google Calendar?',
      zh: '和共享的 Google 日历有什么不同？',
    },
    answer: {
      en: 'Google Calendar wasn\'t built for co-parenting. Kivity gives you colour-coded children, automatic conflict detection, task tracking, co-parent permissions, and a family-first interface — things that require workarounds or multiple tools in Google Calendar.',
      zh: 'Google 日历不是为共同抚养设计的。Kivity 提供按孩子颜色编码、自动冲突检测、任务追踪、共同家长权限管理和以家庭为中心的界面——这些在 Google 日历中需要变通方案或多个工具才能实现。',
    },
  },
];

interface FAQProps {
  isDarkMode: boolean;
  language: string;
}

const FAQ: React.FC<FAQProps> = ({ isDarkMode, language }) => {
  const textColor = isDarkMode ? '#fff' : landingPalette.charcoal;
  const subColor = isDarkMode ? 'rgba(255,255,255,0.6)' : landingPalette.charcoalSecondary;

  return (
    <Box sx={{ backgroundColor: isDarkMode ? landingPalette.sectionB.dark : landingPalette.sectionB.light, py: { xs: 8, md: 10 } }}>
      <Container maxWidth="md">
        <MotionSection>
          <Typography
            variant="h2"
            sx={{ textAlign: 'center', fontWeight: 700, mb: 1, color: textColor }}
          >
            {language === 'zh' ? '常见问题' : 'Questions? We\'ve got answers.'}
          </Typography>
          <Typography
            variant="body1"
            sx={{ textAlign: 'center', color: subColor, mb: 5 }}
          >
            {language === 'zh' ? '以下是家长们最常问的问题。' : 'Here\'s what parents ask most.'}
          </Typography>
        </MotionSection>

        <MotionSection variants={staggerContainer(0.06)}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {faqItems.map((item, i) => (
              <motion.div key={i} variants={fadeUp}>
                <Accordion
                  disableGutters
                  elevation={0}
                  sx={{
                    border: `1px solid ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`,
                    borderRadius: '12px !important',
                    '&:before': { display: 'none' },
                    overflow: 'hidden',
                    backgroundColor: isDarkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.01)',
                  }}
                >
                  <AccordionSummary
                    expandIcon={<ExpandMoreIcon sx={{ color: isDarkMode ? 'rgba(255,255,255,0.5)' : '#64748b' }} />}
                    sx={{
                      px: 3,
                      py: 0.5,
                      '& .MuiAccordionSummary-content': { my: 1.5 },
                    }}
                  >
                    <Typography variant="body1" sx={{ fontWeight: 600, color: textColor }}>
                      {language === 'zh' ? item.question.zh : item.question.en}
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: 3, pb: 2.5, pt: 0 }}>
                    <Typography variant="body2" sx={{ color: subColor, lineHeight: 1.7 }}>
                      {language === 'zh' ? item.answer.zh : item.answer.en}
                    </Typography>
                  </AccordionDetails>
                </Accordion>
              </motion.div>
            ))}
          </Box>
        </MotionSection>
      </Container>
    </Box>
  );
};

export default FAQ;
