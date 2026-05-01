import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Box,
  Paper,
  InputBase,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Fade,
  IconButton,
  useTheme,
  Chip,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  Search as SearchIcon,
  Close as CloseIcon,
  Add as AddIcon,
  Dashboard as DashboardIcon,
  ChildCare as ChildCareIcon,
  Sports as SportsIcon,
  CalendarMonth as CalendarMonthIcon,
  CheckCircle as CheckCircleIcon,
  Person as PersonIcon,
  Settings as SettingsIcon,
  Chat as ChatIcon,
  Assignment as AssignmentIcon,
  ShoppingCart as ShoppingCartIcon,
  ArrowForward as ArrowForwardIcon,
} from '@mui/icons-material';
import { useLanguage } from '../../contexts/LanguageContext';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */
interface CommandItem {
  id: string;
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  group: 'action' | 'navigation' | 'recent';
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  navigate: (path: string) => void;
}

/* ------------------------------------------------------------------ */
/*  Recent searches (localStorage)                                     */
/* ------------------------------------------------------------------ */
const RECENT_KEY = 'kivity_recent_searches';
const MAX_RECENT = 5;

function getRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function addRecentSearch(query: string) {
  const recent = getRecentSearches().filter(r => r !== query);
  recent.unshift(query);
  localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */
const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose, navigate }) => {
  const theme = useTheme();
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Focus input on open
  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  /* ---- Static command items ---- */
  const allItems = useMemo((): CommandItem[] => {
    const actions: CommandItem[] = [
      { id: 'add-activity', label: t('dashboard.quickAddActivity') || 'Add Activity', icon: <AddIcon />, group: 'action', action: () => navigate('/activities?action=add') },
      { id: 'add-child', label: t('nav.addChild') || 'Add Child', icon: <ChildCareIcon />, group: 'action', action: () => navigate('/children?action=add') },
      { id: 'add-task', label: t('dashboard.quickAddTask') || 'Add Task', icon: <AddIcon />, group: 'action', action: () => navigate('/tasks?action=add') },
      { id: 'add-chore', label: t('dashboard.quickAddChore') || 'Add Chore', icon: <AssignmentIcon />, group: 'action', action: () => navigate('/chores?action=add') },
      { id: 'add-message', label: t('dashboard.quickAddMessage') || 'Send Message', icon: <ChatIcon />, group: 'action', action: () => navigate('/messages?action=add') },
    ];

    const navigation: CommandItem[] = [
      { id: 'nav-dashboard', label: t('nav.dashboard') || 'Dashboard', icon: <DashboardIcon />, group: 'navigation', action: () => navigate('/dashboard') },
      { id: 'nav-children', label: t('nav.children') || 'Children', icon: <ChildCareIcon />, group: 'navigation', action: () => navigate('/children') },
      { id: 'nav-activities', label: t('nav.activities') || 'Activities', icon: <SportsIcon />, group: 'navigation', action: () => navigate('/activities') },
      { id: 'nav-calendar', label: t('nav.calendar') || 'Calendar', icon: <CalendarMonthIcon />, group: 'navigation', action: () => navigate('/calendar') },
      { id: 'nav-tasks', label: t('nav.tasks') || 'Tasks', icon: <CheckCircleIcon />, group: 'navigation', action: () => navigate('/tasks') },
      { id: 'nav-chores', label: t('nav.chores') || 'Chores', icon: <AssignmentIcon />, group: 'navigation', action: () => navigate('/chores') },
      { id: 'nav-messages', label: t('nav.messages') || 'Messages', icon: <ChatIcon />, group: 'navigation', action: () => navigate('/messages') },
      { id: 'nav-coparent', label: t('nav.coparents') || 'Co-Parents', icon: <PersonIcon />, group: 'navigation', action: () => navigate('/co-parent-management') },
      { id: 'nav-grocery', label: t('nav.grocery') || 'Grocery', icon: <ShoppingCartIcon />, group: 'navigation', action: () => navigate('/grocery') },
      { id: 'nav-settings', label: t('nav.settings') || 'Settings', icon: <SettingsIcon />, group: 'navigation', action: () => navigate('/settings') },
    ];

    const recent = getRecentSearches().map((q, i) => ({
      id: `recent-${i}`,
      label: q,
      icon: <SearchIcon />,
      group: 'recent' as const,
      action: () => {
        navigate(`/activities?search=${encodeURIComponent(q)}`);
      },
    }));

    return [...actions, ...navigation, ...recent];
  }, [t, navigate]);

  /* ---- Filtered list ---- */
  const filtered = useMemo(() => {
    if (!query.trim()) return allItems;
    const lq = query.toLowerCase();
    return allItems.filter(item =>
      item.label.toLowerCase().includes(lq) ||
      (item.sublabel && item.sublabel.toLowerCase().includes(lq))
    );
  }, [query, allItems]);

  // Clamp selection when list size changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [filtered.length]);

  /* ---- Group and render ---- */
  const grouped = useMemo(() => {
    const groups: { key: string; label: string; items: CommandItem[] }[] = [];
    const actions = filtered.filter(i => i.group === 'action');
    const nav = filtered.filter(i => i.group === 'navigation');
    const recent = filtered.filter(i => i.group === 'recent');

    if (actions.length) groups.push({ key: 'actions', label: t('commandPalette.actions') || 'Actions', items: actions });
    if (nav.length) groups.push({ key: 'nav', label: t('commandPalette.navigation') || 'Go to', items: nav });
    if (recent.length && !query.trim()) groups.push({ key: 'recent', label: t('commandPalette.recent') || 'Recent', items: recent });

    return groups;
  }, [filtered, query, t]);

  // Flat list for keyboard nav index
  const flatItems = useMemo(() => grouped.flatMap(g => g.items), [grouped]);

  /* ---- Execute selected ---- */
  const execute = useCallback((item: CommandItem) => {
    if (query.trim()) addRecentSearch(query.trim());
    item.action();
    onClose();
  }, [query, onClose]);

  /* ---- Keyboard nav ---- */
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % Math.max(flatItems.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + flatItems.length) % Math.max(flatItems.length, 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flatItems[selectedIndex]) {
        execute(flatItems[selectedIndex]);
      } else if (query.trim()) {
        addRecentSearch(query.trim());
        navigate(`/activities?search=${encodeURIComponent(query.trim())}`);
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  }, [flatItems, selectedIndex, execute, query, navigate, onClose]);

  let runningIdx = -1;

  return (
    <Fade in={open}>
      <Box
        sx={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: alpha(theme.palette.background.default, 0.92),
          backdropFilter: 'blur(8px)',
          zIndex: theme.zIndex.modal + 1,
          display: open ? 'flex' : 'none',
          flexDirection: 'column',
          alignItems: 'center',
          pt: { xs: 6, sm: 10 },
          px: 2,
        }}
        onClick={onClose}
      >
        <Paper
          elevation={8}
          onClick={e => e.stopPropagation()}
          sx={{
            width: { xs: '100%', sm: 560, md: 640 },
            maxHeight: { xs: '80vh', sm: '70vh' },
            borderRadius: '16px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            border: `1px solid ${theme.palette.divider}`,
          }}
        >
          {/* ---- Search input ---- */}
          <Box sx={{ display: 'flex', alignItems: 'center', px: 2, py: 1 }}>
            <SearchIcon sx={{ color: theme.palette.text.secondary, mr: 1.5, fontSize: 22 }} />
            <InputBase
              inputRef={inputRef}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('layout.searchPlaceholder') || 'Search or jump to...'}
              sx={{
                flex: 1,
                fontSize: '1.05rem',
                '& input': { py: 1 },
              }}
            />
            <Chip
              label="ESC"
              size="small"
              sx={{
                bgcolor: alpha(theme.palette.text.secondary, 0.08),
                color: theme.palette.text.secondary,
                fontWeight: 600,
                fontSize: '0.7rem',
                height: 24,
                display: { xs: 'none', sm: 'flex' },
                mr: 0.5,
              }}
            />
            <IconButton onClick={onClose} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          {/* ---- Divider ---- */}
          <Box sx={{ height: '1px', bgcolor: theme.palette.divider }} />

          {/* ---- Results ---- */}
          <Box sx={{ overflowY: 'auto', flex: 1, py: 1 }}>
            {grouped.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                {t('commandPalette.noResults') || 'No results found'}
              </Typography>
            ) : (
              grouped.map(group => (
                <Box key={group.key} sx={{ mb: 0.5 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      px: 2, py: 0.75,
                      display: 'block',
                      fontWeight: 700,
                      letterSpacing: 0.5,
                      color: theme.palette.text.secondary,
                      textTransform: 'uppercase',
                      fontSize: '0.68rem',
                    }}
                  >
                    {group.label}
                  </Typography>
                  <List disablePadding dense>
                    {group.items.map(item => {
                      runningIdx++;
                      const idx = runningIdx;
                      return (
                        <ListItemButton
                          key={item.id}
                          selected={idx === selectedIndex}
                          onClick={() => execute(item)}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          sx={{
                            mx: 1,
                            borderRadius: '8px',
                            py: 0.75,
                            '&.Mui-selected': {
                              bgcolor: alpha(theme.palette.primary.main, 0.1),
                            },
                            '&.Mui-selected:hover': {
                              bgcolor: alpha(theme.palette.primary.main, 0.15),
                            },
                          }}
                        >
                          <ListItemIcon sx={{ minWidth: 36, color: theme.palette.text.secondary }}>
                            {item.icon}
                          </ListItemIcon>
                          <ListItemText
                            primary={item.label}
                            primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 500 }}
                          />
                          {idx === selectedIndex && (
                            <ArrowForwardIcon sx={{ fontSize: 16, color: theme.palette.text.secondary }} />
                          )}
                        </ListItemButton>
                      );
                    })}
                  </List>
                </Box>
              ))
            )}
          </Box>

          {/* ---- Footer hint ---- */}
          <Box
            sx={{
              px: 2, py: 1,
              borderTop: `1px solid ${theme.palette.divider}`,
              display: 'flex',
              gap: 2,
              justifyContent: 'center',
            }}
          >
            <Typography variant="caption" color="text.secondary">
              <kbd style={{ fontFamily: 'inherit', fontWeight: 600 }}>&uarr;&darr;</kbd> navigate
            </Typography>
            <Typography variant="caption" color="text.secondary">
              <kbd style={{ fontFamily: 'inherit', fontWeight: 600 }}>Enter</kbd> select
            </Typography>
            <Typography variant="caption" color="text.secondary">
              <kbd style={{ fontFamily: 'inherit', fontWeight: 600 }}>Esc</kbd> close
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Fade>
  );
};

export default CommandPalette;
