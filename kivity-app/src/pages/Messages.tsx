import React, { useState, useEffect } from 'react';
import {
    Box,
    Paper,
    Typography,
    useTheme,
    useMediaQuery,
    IconButton,
    Drawer,
    CircularProgress,
    Button,
    alpha,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ArrowBack as ArrowBackIcon, PeopleAlt as PeopleIcon } from '@mui/icons-material';
import ChatList from '../components/Chat/ChatList';
import ChatWindow from '../components/Chat/ChatWindow';
import { getCoParents } from '../services/coParentService';
import { CoParent } from '../types/coParent';

interface Conversation {
    id: string;
    name: string;
    lastMessage: string;
    timestamp: string;
    unread: number;
    avatar?: string;
}

const mapCoParentToConversation = (cp: CoParent): Conversation => ({
    id: cp.userId,
    name: cp.name || cp.email,
    lastMessage: 'Messaging coming soon',
    timestamp: '',
    unread: 0,
});

const Messages: React.FC = () => {
    const { user } = useAuth();
    const theme = useTheme();
    const navigate = useNavigate();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        if (!user) return;

        const loadCoParents = async () => {
            try {
                setLoading(true);
                const coParents = await getCoParents(user.uid);
                setConversations(coParents.map(mapCoParentToConversation));
            } catch (err) {
                console.error('Failed to load co-parents for messages:', err);
            } finally {
                setLoading(false);
            }
        };

        loadCoParents();
    }, [user]);

    const handleSelect = (id: string) => {
        setSelectedId(id);
        if (isMobile) {
            setMobileOpen(false);
        }
    };

    const selectedConversation = conversations.find(c => c.id === selectedId);

    const conversationList = (
        <>
            <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
                <Typography variant="h6" fontWeight={700}>Messages</Typography>
                <Typography variant="caption" color="text.secondary">
                    Your co-parent contacts
                </Typography>
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, p: 4 }}>
                    <CircularProgress size={32} />
                </Box>
            ) : conversations.length === 0 ? (
                <Box sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flex: 1,
                    p: 4,
                    textAlign: 'center',
                    gap: 2,
                }}>
                    <PeopleIcon sx={{ fontSize: 48, color: alpha(theme.palette.text.secondary, 0.4) }} />
                    <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
                        No contacts yet
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Add a co-parent to start messaging them here.
                    </Typography>
                    <Button
                        variant="contained"
                        size="small"
                        onClick={() => navigate('/co-parent-management')}
                    >
                        Add Co-Parent
                    </Button>
                </Box>
            ) : (
                <Box sx={{ overflowY: 'auto', flexGrow: 1 }}>
                    <ChatList
                        conversations={conversations}
                        selectedId={selectedId}
                        onSelect={handleSelect}
                    />
                </Box>
            )}
        </>
    );

    return (
        <Box sx={{ height: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column' }}>
            <Paper
                elevation={0}
                sx={{
                    flexGrow: 1,
                    display: 'flex',
                    overflow: 'hidden',
                    borderRadius: 4,
                    border: `1px solid ${theme.palette.divider}`,
                }}
            >
                {/* Sidebar (List) */}
                {!isMobile ? (
                    <Box sx={{
                        width: 320,
                        borderRight: `1px solid ${theme.palette.divider}`,
                        display: 'flex',
                        flexDirection: 'column',
                    }}>
                        {conversationList}
                    </Box>
                ) : (
                    <Drawer
                        variant="temporary"
                        open={mobileOpen || !selectedId}
                        onClose={() => setMobileOpen(false)}
                        sx={{
                            '& .MuiDrawer-paper': {
                                boxSizing: 'border-box',
                                width: '80%',
                                display: 'flex',
                                flexDirection: 'column',
                            },
                        }}
                    >
                        {conversationList}
                    </Drawer>
                )}

                {/* Main Chat Window */}
                <Box sx={{
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    bgcolor: theme.palette.background.default,
                }}>
                    {selectedConversation ? (
                        <>
                            {isMobile && (
                                <Box sx={{
                                    p: 1,
                                    display: 'flex',
                                    alignItems: 'center',
                                    borderBottom: `1px solid ${theme.palette.divider}`,
                                }}>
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
                        <Box sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '100%',
                            flexDirection: 'column',
                            opacity: 0.5,
                        }}>
                            <Typography variant="h5" color="text.secondary">
                                Select a conversation
                            </Typography>
                        </Box>
                    )}
                </Box>
            </Paper>
        </Box>
    );
};

export default Messages;
