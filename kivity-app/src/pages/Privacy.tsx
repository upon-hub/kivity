import React from 'react';
import { Container, Typography, Box, Breadcrumbs, Link, Paper, Divider, Button, useTheme, useMediaQuery, alpha } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { Home as HomeIcon, ArrowBack as ArrowBackIcon, PrivacyTip as PrivacyIcon } from '@mui/icons-material';
import Logo from '../components/Logo';
import { glassmorphismStyles, backgroundPatterns, animations } from '../styles/glassmorphism';

const Privacy = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';

  const headingColor1 = isDarkMode ? '#06B6D4' : '#06B6D4';
  const headingColor2 = isDarkMode ? '#F472B6' : '#F472B6';
  const headingColor3 = isDarkMode ? '#A855F7' : '#A855F7';
  const bodyColor = isDarkMode ? '#EAEAEA' : '#333333';
  const subColor = isDarkMode ? '#9CA3AF' : '#666666';

  const sectionHeadingSx = (color: string) => ({
    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
    fontWeight: 600,
    color,
    mt: 4,
    mb: 2,
  });

  const bodySx = {
    fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
    color: bodyColor,
    lineHeight: 1.7,
  };

  const listSx = {
    pl: 4,
    '& li': {
      marginBottom: 1,
      fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
      color: bodyColor,
      lineHeight: 1.7,
    },
  };

  return (
    <Box
      sx={{
        ...backgroundPatterns.meshGradient(theme),
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Animated background overlay */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          ...backgroundPatterns.animatedGradient(theme),
          opacity: 0.05,
          zIndex: 0,
        }}
      />
      <Container maxWidth="md" sx={{ py: 6, position: 'relative', zIndex: 1 }}>
        {/* Logo and Header */}
        <Box sx={{
          display: 'flex',
          justifyContent: 'center',
          mb: 5,
          ...animations.float,
        }}>
          <Logo variant="large" color={isDarkMode ? '#0A84FF' : '#007AFF'} />
        </Box>

        <Breadcrumbs
          sx={{
            mb: 3,
            '& .MuiBreadcrumbs-separator': {
              color: isDarkMode ? 'rgba(255, 255, 255, 0.4)' : 'rgba(0, 0, 0, 0.4)'
            }
          }}
        >
          <Link
            component={RouterLink}
            to="/"
            color="inherit"
            sx={{
              display: 'flex',
              alignItems: 'center',
              color: '#06B6D4',
              '&:hover': { color: '#3B82F6' }
            }}
          >
            <HomeIcon sx={{ mr: 0.5, fontSize: 20 }} />
            Home
          </Link>
          <Typography color={isDarkMode ? '#EAEAEA' : '#333333'}>Privacy Policy</Typography>
        </Breadcrumbs>

        <Paper
          sx={{
            p: { xs: 3, md: 6 },
            ...glassmorphismStyles.hero(theme),
            ...animations.scaleIn,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <PrivacyIcon sx={{ fontSize: '2.5rem', color: '#06B6D4' }} />
            <Typography
              variant="h4"
              component="h1"
              gutterBottom
              sx={{
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                fontWeight: 600,
                color: isDarkMode ? '#FFFFFF' : '#333333',
              }}
            >
              Privacy Policy
            </Typography>
          </Box>
          <Typography
            variant="subtitle1"
            gutterBottom
            sx={{ fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif', color: subColor, mb: 1 }}
          >
            Last updated: March 25, 2026
          </Typography>
          <Typography
            variant="body2"
            sx={{ fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif', color: subColor, mb: 3 }}
          >
            This policy applies to the Kivity web application and mobile apps available at{' '}
            <Link href="https://kivity.app" target="_blank" rel="noopener noreferrer" sx={{ color: '#06B6D4' }}>
              kivity.app
            </Link>.
          </Typography>

          <Divider sx={{ my: 3, borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />

          <Box>
            <Typography paragraph sx={bodySx}>
              At Kivity, your privacy matters. This policy explains what information we collect, why we collect it, how we use it, and what rights you have. We've written it in plain language — no legal jargon.
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 1 — Information We Collect */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor1)}>
              1. Information We Collect
            </Typography>
            <Typography paragraph sx={bodySx}>
              We collect only what we need to run Kivity for your family:
            </Typography>
            <Typography component="ul" sx={{ ...listSx, '& strong': { color: headingColor1, fontWeight: 600 } }}>
              <li>
                <strong>Account Information:</strong> Name, email address, and password when you register directly. If you sign in with Google, we receive the data described in Section 2 below.
              </li>
              <li>
                <strong>Child Profiles:</strong> Names, ages, schools, and activity interests you add for your children. This information is provided by you and is never collected directly from children.
              </li>
              <li>
                <strong>Activity Data:</strong> Scheduled activities, dates, times, locations, and notes you create in the app.
              </li>
              <li>
                <strong>Co-Parent Connections:</strong> Email addresses of co-parents you invite. They receive an invitation and must accept before any data is shared between accounts.
              </li>
              <li>
                <strong>Usage Information:</strong> Basic app interaction data (page views, feature usage) to help us improve Kivity. We do not use cross-site tracking or advertising trackers.
              </li>
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 2 — Google Sign-In & Your Data */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor2)}>
              2. Google Sign-In &amp; Your Data
            </Typography>
            <Typography paragraph sx={bodySx}>
              This section explains exactly how Kivity handles data from Google accounts, as required by the{' '}
              <Link
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                sx={{ color: headingColor2 }}
              >
                Google API Services User Data Policy
              </Link>.
            </Typography>

            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: bodyColor, mb: 0.5, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
              What data we access from Google
            </Typography>
            <Typography paragraph sx={bodySx}>
              When you choose "Sign in with Google", Google shares three things with us: your <strong>email address</strong>, your <strong>display name</strong>, and your <strong>profile photo URL</strong>. We request only the standard <code>email</code>, <code>profile</code>, and <code>openid</code> OAuth scopes. We do not access your Google Contacts, Google Calendar, Gmail, Google Drive, or any other Google service. We do not request or receive your Google password.
            </Typography>

            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: bodyColor, mb: 0.5, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
              How we use your Google account data
            </Typography>
            <Typography paragraph sx={bodySx}>
              Your Google account data is used for one purpose only: to create and identify your Kivity account. Your name is displayed in your profile, and your email is used for account login and service notifications (such as co-parent invitations and activity reminders). We do not use your Google data for advertising, we do not build profiles for ad targeting, and we do not sell it to anyone.
            </Typography>

            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: bodyColor, mb: 0.5, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
              Who we share your Google data with
            </Typography>
            <Typography paragraph sx={bodySx}>
              Your Google account data is stored in our database (Supabase, a US-based PostgreSQL provider). It is not shared with advertisers, data brokers, or any third party for commercial purposes. It is not visible to other Kivity users — including co-parents you connect with — unless you explicitly share it through the app. The only circumstances in which we would disclose your data are if required by law or to protect the safety of our users.
            </Typography>

            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: bodyColor, mb: 0.5, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
              How we protect your Google data
            </Typography>
            <Typography paragraph sx={bodySx}>
              Your data is stored in Supabase PostgreSQL with Row Level Security (RLS) enforced at the database level — this means no other user can read your data even if they somehow bypassed the application. All data travels between your device and our servers over HTTPS with TLS 1.2 or higher. Passwords are hashed and salted by Supabase Auth. Importantly, <strong>we never store your Google OAuth tokens</strong> — once sign-in is complete, we retain only your name, email, and profile photo.
            </Typography>

            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: bodyColor, mb: 0.5, fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif' }}>
              How long we keep it, and how to delete it
            </Typography>
            <Typography paragraph sx={bodySx}>
              Your Google account data stays in Kivity for as long as your account is open. To delete everything: go to <strong>Profile → Account Settings → Delete Account</strong>, or email us at{' '}
              <Link href="mailto:privacy@kivity.app" sx={{ color: headingColor2 }}>privacy@kivity.app</Link>. When your account is deleted, all personal data — including anything sourced from Google — is permanently removed from our systems within 30 days.
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 3 — How We Use Your Information */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor3)}>
              3. How We Use Your Information
            </Typography>
            <Typography paragraph sx={bodySx}>
              We use the information we collect to:
            </Typography>
            <Typography component="ul" sx={listSx}>
              <li>Provide, maintain, and improve Kivity's features</li>
              <li>Send activity reminders, co-parent notifications, and account alerts</li>
              <li>Process payments (handled by PayPal — we never see your payment card details)</li>
              <li>Respond to your support requests</li>
              <li>Understand how families use the app so we can improve it</li>
              <li>Detect and prevent abuse or unauthorized access</li>
            </Typography>
            <Typography paragraph sx={{ ...bodySx, mt: 2 }}>
              We do not use your data to serve ads, build advertising profiles, or sell insights to third parties.
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 4 — Sharing Your Information */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor1)}>
              4. Sharing Your Information
            </Typography>
            <Typography paragraph sx={bodySx}>
              We share your information only in these circumstances:
            </Typography>
            <Typography component="ul" sx={{ ...listSx, '& strong': { color: headingColor1, fontWeight: 600 } }}>
              <li>
                <strong>With co-parents you invite:</strong> When you use the co-parenting feature, the co-parent you connect with can see the shared children's activities. You control who you connect with and can disconnect at any time.
              </li>
              <li>
                <strong>With service providers:</strong> Supabase (database), Vercel (hosting), PayPal (payments), and Resend (transactional email). Each provider processes only the data necessary for their service and is bound by appropriate data agreements.
              </li>
              <li>
                <strong>If required by law:</strong> We will disclose data if compelled by a valid legal process. We will notify you where legally permitted before doing so.
              </li>
              <li>
                <strong>In a business transfer:</strong> If Kivity is acquired or merges with another company, your data would transfer to the new entity, and you would be notified in advance.
              </li>
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 5 — Data Security */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor2)}>
              5. Data Security
            </Typography>
            <Typography paragraph sx={bodySx}>
              We take security seriously and have implemented the following protections:
            </Typography>
            <Typography component="ul" sx={listSx}>
              <li>All data in transit is encrypted using HTTPS / TLS 1.2 or higher</li>
              <li>Database access is protected by Supabase Row Level Security (RLS) — each user can only access their own data at the database level, regardless of what the application layer does</li>
              <li>Authentication is managed by Supabase Auth — passwords are hashed and salted using bcrypt and are never stored in plain text</li>
              <li>Google OAuth tokens are never stored on our servers — only your name, email, and profile photo are retained after sign-in</li>
              <li>All admin operations are logged in an audit trail accessible only to administrators</li>
            </Typography>
            <Typography paragraph sx={{ ...bodySx, mt: 2 }}>
              No system is 100% secure, and we cannot guarantee absolute security. If you believe your account has been compromised, contact us immediately at{' '}
              <Link href="mailto:privacy@kivity.app" sx={{ color: headingColor2 }}>privacy@kivity.app</Link>.
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 6 — Children's Privacy */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor3)}>
              6. Children's Privacy
            </Typography>
            <Typography paragraph sx={bodySx}>
              Kivity is designed for parents and caregivers — not children. We do not knowingly collect personal information directly from anyone under 13. Information about children (names, ages, activities) is provided by the parent or legal guardian who holds the account. If you believe a child has provided us personal information without parental consent, contact us at{' '}
              <Link href="mailto:privacy@kivity.app" sx={{ color: headingColor3 }}>privacy@kivity.app</Link> and we will delete it promptly.
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 7 — Your Rights and Choices */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor1)}>
              7. Your Rights and Choices
            </Typography>
            <Typography paragraph sx={bodySx}>
              You have control over your data:
            </Typography>
            <Typography component="ul" sx={listSx}>
              <li>Access and update your account information at any time through your profile settings</li>
              <li>Opt out of promotional emails by using the unsubscribe link in any marketing email</li>
              <li>Request a copy of the data we hold about you by emailing privacy@kivity.app</li>
              <li>Delete your account and all associated data (see Section 8 for details)</li>
              <li>Disconnect co-parents or remove shared child profiles at any time</li>
              <li>If you are in the EU/EEA, you may have additional rights under GDPR including the right to object to processing and the right to data portability — contact us to exercise these rights</li>
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 8 — Data Retention & Deletion */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor2)}>
              8. Data Retention &amp; Deletion
            </Typography>
            <Typography paragraph sx={bodySx}>
              We keep your data only as long as needed:
            </Typography>
            <Typography component="ul" sx={listSx}>
              <li><strong>Active accounts:</strong> Data is retained for as long as your account remains open</li>
              <li><strong>Deleted accounts:</strong> All personal data is permanently purged within 30 days of account deletion</li>
              <li><strong>How to delete your account:</strong> Profile → Account Settings → Delete Account. Alternatively, email <Link href="mailto:privacy@kivity.app" sx={{ color: headingColor2 }}>privacy@kivity.app</Link> with the subject "Delete my account" and we will process your request within 7 business days</li>
              <li><strong>Legal holds:</strong> Some records (such as payment history) may be retained longer where required by applicable law or tax regulations</li>
              <li><strong>Backups:</strong> Your data may persist in encrypted backup snapshots for up to 90 days after deletion, after which it is purged from backups as well</li>
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 9 — International Data Transfers */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor3)}>
              9. International Data Transfers
            </Typography>
            <Typography paragraph sx={bodySx}>
              Kivity is operated from New Zealand. Our database and hosting providers (Supabase and Vercel) are US-based, so your data may be stored and processed in the United States. By using Kivity, you consent to this transfer. Both Supabase and Vercel maintain robust data protection practices and comply with applicable privacy frameworks.
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 10 — Third-Party Services */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor1)}>
              10. Third-Party Services
            </Typography>
            <Typography paragraph sx={bodySx}>
              Kivity integrates with the following third-party services. Each has its own privacy policy:
            </Typography>
            <Typography component="ul" sx={{ ...listSx, '& strong': { color: headingColor1, fontWeight: 600 } }}>
              <li><strong>Supabase</strong> — Database and authentication (supabase.com)</li>
              <li><strong>Vercel</strong> — Web hosting (vercel.com)</li>
              <li><strong>Google</strong> — Optional OAuth sign-in (policies.google.com/privacy)</li>
              <li><strong>Stripe</strong> — Primary payment processing for Premium upgrades (stripe.com/privacy)</li>
              <li><strong>PayPal</strong> — Alternative/legacy payment processing (paypal.com/privacy)</li>
              <li><strong>Resend</strong> — Transactional email delivery (resend.com/privacy)</li>
            </Typography>
            <Typography paragraph sx={{ ...bodySx, mt: 2 }}>
              We are not responsible for the privacy practices of these third-party services. We encourage you to review their policies.
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 11 — Changes to This Policy */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor2)}>
              11. Changes to This Privacy Policy
            </Typography>
            <Typography paragraph sx={bodySx}>
              We may update this policy from time to time. When we make material changes, we will update the "Last updated" date at the top and notify you by email or an in-app notice. We encourage you to review this policy periodically. Continued use of Kivity after changes take effect constitutes your acceptance of the updated policy.
            </Typography>

            {/* ------------------------------------------------------------------ */}
            {/* Section 12 — Contact Us */}
            {/* ------------------------------------------------------------------ */}
            <Typography variant="h6" gutterBottom sx={sectionHeadingSx(headingColor3)}>
              12. Contact Us
            </Typography>
            <Typography paragraph sx={bodySx}>
              If you have questions about this Privacy Policy, want to exercise your data rights, or need to report a privacy concern:
            </Typography>
            <Typography component="ul" sx={{ ...listSx, '& strong': { color: headingColor3, fontWeight: 600 } }}>
              <li><strong>Email:</strong> <Link href="mailto:privacy@kivity.app" sx={{ color: headingColor3 }}>privacy@kivity.app</Link></li>
              <li><strong>Support:</strong> <Link href="mailto:support@kivity.app" sx={{ color: headingColor3 }}>support@kivity.app</Link></li>
            </Typography>
            <Typography paragraph sx={{ ...bodySx, mt: 2 }}>
              We aim to respond to all privacy requests within 7 business days.
            </Typography>
          </Box>

          <Divider sx={{ my: 3, borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }} />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
            <Button
              component={RouterLink}
              to="/"
              startIcon={<ArrowBackIcon />}
              sx={{
                borderRadius: '12px',
                textTransform: 'none',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                borderColor: isDarkMode ? 'rgba(6, 182, 212, 0.5)' : 'rgba(6, 182, 212, 0.3)',
                color: '#06B6D4',
                '&:hover': {
                  borderColor: '#06B6D4',
                  backgroundColor: isDarkMode ? 'rgba(6, 182, 212, 0.1)' : 'rgba(6, 182, 212, 0.05)',
                }
              }}
            >
              Back to Home
            </Button>
            <Button
              component={RouterLink}
              to="/terms"
              variant="contained"
              sx={{
                borderRadius: '12px',
                background: 'linear-gradient(45deg, #F472B6 30%, #A855F7 90%)',
                textTransform: 'none',
                fontFamily: '"Inter", "SF Pro", "Poppins", sans-serif',
                boxShadow: '0 4px 12px rgba(244, 114, 182, 0.3)',
                '&:hover': { boxShadow: '0 6px 16px rgba(244, 114, 182, 0.45)' }
              }}
            >
              Terms of Service
            </Button>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default Privacy;
