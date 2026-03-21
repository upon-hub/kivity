import React from 'react';
import { Box, Container, Grid, Typography, Link, Stack, alpha, useTheme } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

const Footer: React.FC = () => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const { language } = useLanguage();

  const footerLinks = [
    {
      title: language === 'zh' ? '产品' : 'Product',
      links: [
        { label: language === 'zh' ? '功能' : 'Features', href: '/', internal: true },
        { label: language === 'zh' ? '安全与隐私' : 'Security & Privacy', href: '/privacy', internal: true },
        { label: language === 'zh' ? '定价' : 'Pricing', href: '/', internal: true },
      ]
    },
    {
      title: language === 'zh' ? '关于我们' : 'About Kivity',
      links: [
        { label: language === 'zh' ? '我们的使命' : 'Our Mission', href: '/about', internal: true },
        { label: language === 'zh' ? '联系我们' : 'Contact Us', href: 'mailto:support@kivity.app', internal: false },
      ]
    },
    {
      title: language === 'zh' ? '法律' : 'Legal',
      links: [
        { label: language === 'zh' ? '隐私政策' : 'Privacy Policy', href: '/privacy', internal: true },
        { label: language === 'zh' ? '服务条款' : 'Terms of Service', href: '/terms', internal: true },
      ]
    }
  ];

  const linkSx = {
    textDecoration: 'none',
    fontSize: '0.875rem',
    transition: 'color 0.2s',
    cursor: 'pointer',
    '&:hover': {
      color: '#F59E0B'
    }
  };

  return (
    <Box
      component="footer"
      sx={{
        py: 4,
        bgcolor: isDarkMode ? '#0f172a' : '#f8fafc',
        borderTop: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={3}>
          {footerLinks.map((column, index) => (
            <Grid item xs={6} sm={4} key={index}>
              <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 1.5 }}>
                {column.title}
              </Typography>
              <Stack spacing={1}>
                {column.links.map((link, i) => (
                  link.internal ? (
                    <Link
                      key={i}
                      component={RouterLink}
                      to={link.href}
                      color="text.secondary"
                      sx={linkSx}
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <Link
                      key={i}
                      href={link.href}
                      color="text.secondary"
                      sx={linkSx}
                    >
                      {link.label}
                    </Link>
                  )
                ))}
              </Stack>
            </Grid>
          ))}
        </Grid>

        <Box
          sx={{
            mt: 3,
            pt: 2,
            borderTop: `1px solid ${alpha(isDarkMode ? '#ffffff' : '#000000', 0.1)}`,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1,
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
