import React, { useState } from 'react';
import {
    Box,
    Paper,
    Grid,
    Typography,
    useTheme,
    useMediaQuery,
    IconButton,
    Drawer,
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { Menu as MenuIcon, ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import ChatList from '../components/Chat/ChatList';
import ChatWindow from '../components/Chat/ChatWindow';

// Mock Data
const MOCK_CONVERSATIONS = [
    { id: '1', name: 'Sarah (Mom)', lastMessage: 'I\'ll leave work at 4.', timestamp: '10:30 AM', unread: 0, avatar: 'https://i.pravatar.cc/150?img=5' },
    { id: '2', name: 'Grandma', lastMessage: 'Can I pick up the kids?', timestamp: 'Yesterday', unread: 2, avatar: 'https://i.pravatar.cc/150?img=10' },
    { id: '3', name: 'Soccer Coach', lastMessage: 'Practice cancelled due to rain', timestamp: 'Tue', unread: 0 },
];

const Messages: React.FC = () => {
    const { user } = useAuth();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleSelect = (id: string) => {
        setSelectedId(id);
        if (isMobile) {
            setMobileOpen(false);
        }
    };

    const selectedConversation = MOCK_CONVERSATIONS.find(c => c.id === selectedId);

    return (
        <Box sx={{ height: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column' }}>
            <Paper elevation={0} sx={{ flexGrow: 1, display: 'flex', overflow: 'hidden', borderRadius: 4, border: `1px solid ${theme.palette.divider}` }}>
                {/* Sidebar (List) */}
                {!isMobile ? (
                    <Box sx={{ width: 320, borderRight: `1px solid ${theme.palette.divider}`, display: 'flex', flexDirection: 'column' }}>
                        <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
                            <Typography variant="h6" fontWeight={700}>Messages</Typography>
                        </Box>
                        <Box sx={{ overflowY: 'auto', flexGrow: 1 }}>
                            <ChatList conversations={MOCK_CONVERSATIONS} selectedId={selectedId} onSelect={handleSelect} />
                        </Box>
                    </Box>
                ) : (
                    <Drawer
                        variant="temporary"
                        open={mobileOpen || !selectedId} // Open if no chat selected on mobile
                        onClose={() => setMobileOpen(false)}
                        sx={{
                            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: '80%' },
                        }}
                    >
                        <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
                            <Typography variant="h6" fontWeight={700}>Messages</Typography>
                        </Box>
                        <ChatList conversations={MOCK_CONVERSATIONS} selectedId={selectedId} onSelect={handleSelect} />
                    </Drawer>
                )}

                {/* Main Chat Window */}
                <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', bgcolor: theme.palette.background.default }}>
                    {selectedConversation ? (
                        <>
                            {isMobile && (
                                <Box sx={{ p: 1, display: 'flex', alignItems: 'center', borderBottom: `1px solid ${theme.palette.divider}` }}>
                                    <IconButton onClick={() => setSelectedId(null)}>
                                        <ArrowBackIcon />
                                    </IconButton>
                                    <Typography variant="subtitle1" fontWeight="bold" sx={{ ml: 1 }}>
                                        {selectedConversation.name}
                                    </Typography>
                                </Box>
                            )}
                            <ChatWindow
                                conversationId={selectedConversation.id}
                                recipientName={selectedConversation.name}
                                recipientAvatar={selectedConversation.avatar}
                            />
                        </>
                    ) : (
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', opacity: 0.5 }}>
                            <Typography variant="h5" color="text.secondary">Select a conversation</Typography>
                        </Box>
                    )}
                </Box>
            </Paper>
        </Box>
    );
};

export default Messages;
