import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Box,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Typography,
    Avatar,
    Drawer,
    useTheme,
    alpha,
    Toolbar // Import Toolbar for spacer
} from '@mui/material';
import {
    Dashboard as DashboardIcon,
    ChildCare as ChildCareIcon,
    Sports as SportsIcon,
    CalendarMonth as CalendarIcon,
    Assignment as AssignmentIcon,
    CheckCircle as CheckCircleIcon,
    ShoppingCart as ShoppingCartIcon,
    Person as PersonIcon,
    Settings as SettingsIcon,
    Logout as LogoutIcon,
    ChevronLeft as ChevronLeftIcon,
    ChevronRight as ChevronRightIcon,
    Search as SearchIcon
} from '@mui/icons-material';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import Logo from '../Logo';
import ThemeToggle from '../Layout/ThemeToggle';
import LanguageToggle from '../Layout/LanguageToggle';

const drawerWidth = 250;
const collapsedDrawerWidth = 72;

interface SidebarProps {
    open: boolean;
    onClose: () => void;
    variant: 'permanent' | 'temporary';
    collapsed?: boolean;
    onCollapse?: () => void;
    onSearch?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ open, onClose, variant, collapsed = false, onCollapse, onSearch }) => {
    const theme = useTheme();
    const { t } = useLanguage();
    const location = useLocation();
    const navigate = useNavigate();
    const { user, userProfile, logout, isAdmin } = useAuth();

    const menuItems = [
        { text: t('nav.search'), icon: <SearchIcon />, action: onSearch, path: '#' },
        { text: t('nav.dashboard'), icon: <DashboardIcon />, path: '/dashboard' },
        ...(isAdmin ? [{ text: t('nav.adminPanel'), icon: <SettingsIcon />, path: '/admin-panel' }] : []),
        { text: t('nav.children'), icon: <ChildCareIcon />, path: '/children' },
        { text: t('nav.activities'), icon: <SportsIcon />, path: '/activities' },
        { text: t('nav.calendar'), icon: <CalendarIcon />, path: '/calendar' },
        { text: t('nav.chores'), icon: <AssignmentIcon />, path: '/chores' },
        { text: t('nav.tasks'), icon: <CheckCircleIcon />, path: '/tasks' },
        { text: t('nav.grocery'), icon: <ShoppingCartIcon />, path: '/grocery' },
        { text: t('nav.coparents'), icon: <PersonIcon />, path: '/co-parent-management' },
        { text: t('nav.settings'), icon: <SettingsIcon />, path: '/settings' },
    ];

    const handleNavClick = (item: any) => {
        if (item.action) {
            item.action();
            if (variant === 'temporary') onClose();
            return;
        }
        navigate(item.path);
        if (variant === 'temporary') onClose();
    };

    const drawerContent = (
        <Box
            sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, #111827 100%)`,
                color: 'white',
                p: 2
            }}
        >
            {/* Brand */}
            <Box sx={{
                mb: 4,
                px: collapsed ? 1 : 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: collapsed ? 'center' : 'flex-start',
                gap: 2,
                minHeight: 40
            }}>
                {collapsed ? (
                    <Logo variant="small" color="white" />
                ) : (
                    <Logo variant="large" color="white" />
                )}
            </Box>



            {/* Navigation */}
            <List sx={{ flexGrow: 1 }}>
                {menuItems.map((item) => {
                    const isActive = location.pathname.startsWith(item.path) && item.path !== '#';
                    return (
                        <ListItem key={item.text} disablePadding sx={{ mb: 1 }}>
                            <ListItemButton
                                onClick={() => handleNavClick(item)}
                                sx={{
                                    borderRadius: '12px', // Pill shape
                                    backgroundColor: isActive ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
                                    backdropFilter: isActive ? 'blur(10px)' : 'none',
                                    borderLeft: isActive ? `4px solid ${theme.palette.secondary.main}` : '4px solid transparent',
                                    '&:hover': {
                                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                                    },
                                    px: 2,
                                    py: 1.5,
                                    transition: 'all 0.2s ease-in-out'
                                }}
                            >
                                <ListItemIcon sx={{ color: isActive ? theme.palette.secondary.main : 'rgba(255, 255, 255, 0.7)', minWidth: 40 }}>
                                    {item.icon}
                                </ListItemIcon>
                                <ListItemText
                                    primary={item.text}
                                    sx={{ opacity: collapsed ? 0 : 1, display: collapsed ? 'none' : 'block' }}
                                    primaryTypographyProps={{
                                        fontWeight: isActive ? 700 : 500,
                                        color: isActive ? 'white' : 'rgba(255, 255, 255, 0.9)',
                                        fontSize: '0.95rem'
                                    }}
                                />
                            </ListItemButton>
                        </ListItem>
                    );
                })}
            </List>

            {/* Collapse Button (Desktop Only) */}
            {variant === 'permanent' && onCollapse && (
                <Box sx={{ display: 'flex', justifyContent: collapsed ? 'center' : 'flex-end', px: 2, mb: 2 }}>
                    <Box
                        onClick={onCollapse}
                        sx={{
                            cursor: 'pointer',
                            p: 1,
                            borderRadius: '50%',
                            color: 'rgba(255,255,255,0.5)',
                            '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', color: 'white' }
                        }}
                    >
                        {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
                    </Box>
                </Box>
            )}

            {/* Toggles (Theme/Lang) */}
            {!collapsed && (
                <Box sx={{ px: 2, mb: 2, display: 'flex', gap: 1 }}>
                    <ThemeToggle />
                    <LanguageToggle />
                </Box>
            )}

            {/* User / Logout */}
            <Box sx={{ mt: 'auto', pt: 2, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <ListItemButton
                    onClick={() => navigate('/profile')}
                    sx={{
                        borderRadius: '12px',
                        mb: 1,
                        '&:hover': {
                            backgroundColor: 'rgba(255, 255, 255, 0.1)'
                        }
                    }}
                >
                    <Avatar
                        sx={{ width: 40, height: 40, mr: collapsed ? 0 : 2, bgcolor: theme.palette.secondary.main }}
                        src={userProfile?.photoURL || user?.photoURL || ''}
                    >
                        {user?.displayName?.[0] || 'U'}
                    </Avatar>
                    {!collapsed && (
                        <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                {user?.displayName || 'The Family'}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                                View Profile
                            </Typography>
                        </Box>
                    )}
                </ListItemButton>
            </Box>
        </Box>
    );

    return (
        <Box
            component="nav"
            sx={{ width: { md: collapsed ? collapsedDrawerWidth : drawerWidth }, flexShrink: { md: 0 }, transition: 'width 0.2s' }}
        >
            {/* Mobile Drawer */}
            <Drawer
                variant="temporary"
                open={open && variant === 'temporary'}
                onClose={onClose}
                ModalProps={{ keepMounted: true }}
                sx={{
                    display: { xs: 'block', md: 'none' },
                    '& .MuiDrawer-paper': {
                        boxSizing: 'border-box',
                        width: drawerWidth,
                        border: 'none',
                        bgcolor: 'transparent'
                    },
                }}
            >
                {drawerContent}
            </Drawer>

            {/* Desktop Drawer */}
            <Drawer
                variant="permanent"
                open
                sx={{
                    display: { xs: 'none', md: 'block' },
                    '& .MuiDrawer-paper': {
                        boxSizing: 'border-box',
                        width: collapsed ? collapsedDrawerWidth : drawerWidth,
                        border: 'none',
                        borderRight: `1px solid ${alpha('#ffffff', 0.1)}`,
                        bgcolor: 'transparent',
                        overflowX: 'hidden',
                        transition: theme.transitions.create('width', {
                            easing: theme.transitions.easing.sharp,
                            duration: theme.transitions.duration.enteringScreen,
                        }),
                    },
                }}
            >
                {drawerContent}
            </Drawer>
        </Box>
    );
};

export default Sidebar;
