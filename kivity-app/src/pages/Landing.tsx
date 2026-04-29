import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, useTheme } from '@mui/material';
import { useLanguage } from '../contexts/LanguageContext';
import Footer from '../components/Footer';
import { landingPalette } from '../components/Landing/landingPalette';
import {
  LandingNav,
  LandingHero,
  SocialProofStrip,
  HowItWorks,
  BeforeAfter,
  FeatureShowcase,
  Testimonials,
  FAQ,
  PricingSection,
  TrustSection,
  FooterCTA,
  StickyMobileCTA,
} from '../components/Landing';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const { language } = useLanguage();

  const [heroVisible, setHeroVisible] = useState(false);
  const [scrolled, setScrolled] = useState(() => window.scrollY > 50);

  // Supabase sends OAuth server-side errors to the Site URL (landing page) instead of
  // /auth/callback. Detect error params in query string or hash and forward to /login.
  useEffect(() => {
    const errCode = searchParams.get('error');
    const errDesc = searchParams.get('error_description');
    if (errCode || errDesc) {
      const params = new URLSearchParams();
      if (errCode) params.set('error', errCode);
      if (errDesc) params.set('error_description', errDesc);
      navigate(`/login?${params.toString()}`, { replace: true });
      return;
    }
    const hash = window.location.hash.slice(1);
    if (hash) {
      const hashParams = new URLSearchParams(hash);
      const hashErr = hashParams.get('error');
      const hashErrDesc = hashParams.get('error_description');
      if (hashErr || hashErrDesc) {
        const params = new URLSearchParams();
        if (hashErr) params.set('error', hashErr);
        if (hashErrDesc) params.set('error_description', hashErrDesc);
        navigate(`/login?${params.toString()}`, { replace: true });
        return;
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    setHeroVisible(true);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToFeatures = () => {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToPricing = () => {
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: isDarkMode ? landingPalette.sectionA.dark : landingPalette.sectionB.light }}>
      <LandingNav scrolled={scrolled} isDarkMode={isDarkMode} language={language} scrollToPricing={scrollToPricing} />
      <LandingHero heroVisible={heroVisible} isDarkMode={isDarkMode} language={language} navigate={navigate} scrollToFeatures={scrollToFeatures} />
      <SocialProofStrip isDarkMode={isDarkMode} language={language} />
      <HowItWorks isDarkMode={isDarkMode} language={language} />
      <BeforeAfter isDarkMode={isDarkMode} language={language} />
      <FeatureShowcase isDarkMode={isDarkMode} language={language} />
      <Testimonials isDarkMode={isDarkMode} language={language} />
      <FAQ isDarkMode={isDarkMode} language={language} />
      <PricingSection isDarkMode={isDarkMode} language={language} />
      <TrustSection isDarkMode={isDarkMode} language={language} />
      <FooterCTA isDarkMode={isDarkMode} language={language} navigate={navigate} />
      <Footer />
      <StickyMobileCTA isDarkMode={isDarkMode} language={language} navigate={navigate} />
    </Box>
  );
};

export default LandingPage;
