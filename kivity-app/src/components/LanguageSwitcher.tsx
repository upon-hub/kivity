import React from 'react';
import { IconButton, Menu, MenuItem, Box, Typography } from '@mui/material';
import { Language as LanguageIcon } from '@mui/icons-material';
import { useLanguage, Language } from '../contexts/LanguageContext';

interface LanguageSwitcherProps {
  color?: string;
  hoverBg?: string;
}

const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ color, hoverBg }) => {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const { language, setLanguage } = useLanguage();

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLanguageChange = (newLanguage: Language) => {
    setLanguage(newLanguage);
    handleClose();
  };

  const languages = [
    { code: 'en' as Language, name: 'English', flag: '🇺🇸' },
    { code: 'zh' as Language, name: '中文', flag: '🇨🇳' }
  ];

  const currentLanguage = languages.find(lang => lang.code === language);

  const resolvedHoverBg = hoverBg ?? 'rgba(255, 255, 255, 0.1)';

  return (
    <>
      <IconButton
        onClick={handleClick}
        sx={{
          color: color ?? 'inherit',
          '&:hover': {
            backgroundColor: resolvedHoverBg,
          }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <span style={{ fontSize: '1.2rem' }}>{currentLanguage?.flag}</span>
          <LanguageIcon sx={{ fontSize: '1.1rem' }} />
        </Box>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        PaperProps={{
          sx: {
            minWidth: 120,
            backgroundColor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider'
          }
        }}
      >
        {languages.map((lang) => (
          <MenuItem
            key={lang.code}
            onClick={() => handleLanguageChange(lang.code)}
            selected={language === lang.code}
            sx={{
              fontSize: '0.9rem',
              '&.Mui-selected': {
                backgroundColor: 'primary.main',
                color: 'primary.contrastText',
                '&:hover': {
                  backgroundColor: 'primary.dark'
                }
              }
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <span>{lang.flag}</span>
              <Typography variant="body2">{lang.name}</Typography>
            </Box>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

export default LanguageSwitcher;
