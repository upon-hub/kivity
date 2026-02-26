import React from 'react';
import { Box, Container, Grid, Typography, Link, Stack, alpha, useTheme } from '@mui/material';
import { useLanguage } from '../contexts/LanguageContext';
import Logo from './Logo';

const Footer: React.FC = () => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const { language } = useLanguage();

  const footerLinks = [
    {
      title: language === 'zh' ? '产品' : 'Product',
      links: [
        { label: language === 'zh' ? '功能' : 'Features', href: '#' },
        { label: language === 'zh' ? '安全与隐私' : 'Security & Privacy', href: '#' },
        { label: language === 'zh' ? '定价' : 'Pricing', href: '#' },
      ]
    },
    {
      title: language === 'zh' ? '关于我们' : 'About Kivity',
      links: [
        { label: language === 'zh' ? '我们的使命' : 'Our Mission', href: '#' },
        { label: language === 'zh' ? '联系我们' : 'Contact Us', href: '#' },
      ]
    },
    {
      title: language === 'zh' ? '法律' : 'Legal',
      links: [
        { label: language === 'zh' ? '隐私政策' : 'Privacy Policy', href: '#' },
        { label: language === 'zh' ? '服务条款' : 'Terms of Service', href: '#' },
      ]
    }
  ];

  return (
    <Box
      component="footer"
      sx={{
        py: 8,
        bgcolor: isDarkMode ? '#0f172a' : '#f8fafc',
        borderTop: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={6}>
          {/* Brand Info */}
          <Grid item xs={12} md={4}>
            <Box mb={2}>
              <Logo variant="large" showText />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2, maxWidth: 300 }}>
              {language === 'zh' 
                ? 'Kivity 旨在帮助父母和离异家庭分担育儿负荷，提供一个绝对安全、私密的平台来管理孩子们的活动和生活。' 
                : 'Kivity helps parents and co-parents share the load. A deeply secure, private platform to manage your kids\' activities without the chaos.'}
            </Typography>
            <Typography variant="body2" sx={{ color: '#F59E0B', fontWeight: 600 }}>
              {language === 'zh' ? '由一个了解您需求的初创团队用心打造。' : 'Built with love by a startup that understands.'}
            </Typography>
          </Grid>

          {/* Links */}
          {footerLinks.map((column, index) => (
            <Grid item xs={6} md={2} key={index}>
              <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 2 }}>
                {column.title}
              </Typography>
              <Stack spacing={1.5}>
                {column.links.map((link, i) => (
                  <Link
                    key={i}
                    href={link.href}
                    color="text.secondary"
                    sx={{
                      textDecoration: 'none',
                      fontSize: '0.875rem',
                      transition: 'color 0.2s',
                      '&:hover': {
                        color: '#F59E0B'
                      }
                    }}
                  >
                    {link.label}
                  </Link>
                ))}
              </Stack>
            </Grid>
          ))}
        </Grid>

        <Box
          sx={{
            mt: 8,
            pt: 4,
            borderTop: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2
          }}
        >
          <Typography variant="body2" color="text.secondary">
            © {new Date().getFullYear()} Kivity. {language === 'zh' ? '保留所有权利。' : 'All rights reserved.'}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 1 }}>
            🔒 {language === 'zh' ? '您的数据是安全且未被追踪的。' : 'Your data is secure and untracked.'}
          </Typography>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
