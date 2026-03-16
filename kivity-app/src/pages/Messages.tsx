import React, { useState, useEffect } from 'react';
import {
    Box,
    Container,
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
import { ArrowBack as ArrowBackIcon, PeopleAlt as PeopleIcon, Lock as LockIcon } from '@mui/icons-material';
import ChatList from '../components/Chat/ChatList';
import ChatWindow from '../components/Chat/ChatWindow';
import { getCoParents } from '../services/coParentService';
import { CoParent } from '../types/coParent';
import { ConversationSummary, getConversationId } from '../types/message';
import { getMessages, markAsRead, getUnreadCount } from '../services/messageService';
import { logger } from '../utils/logger';
import { useLanguage } from '../contexts/LanguageContext';

const Messages: React.FC = () => {
    const { user, userProfile } = useAuth();
    const theme = useTheme();
    const navigate = useNavigate();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));
    const { t } = useLanguage();

    const [conversations, setConversations] = useState<ConversationSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [mobileOpen, setMobileOpen] = useState(true);

    useEffect(() => {
        if (!user) return;

        const loadConversations = async () => {
            try {
                setLoading(true);
                const coParents: CoParent[] = await getCoParents(user.uid);

                const summaries: ConversationSummary[] = coParents.map((cp) => ({
                    conversationId: getConversationId(user.uid, cp.userId),
                    otherUserId: cp.userId,
                    otherUserName: cp.name || cp.email,
                    lastMessage: '',
                    lastMessageAt: '',
                    unreadCount: 0,
                    avatar: undefined,
                }));

                // Enrich each conversation with its last message
                const enriched = await Promise.all(
                    summaries.map(async (conv) => {
                        try {
                            const msgs = await getMessages(conv.conversationId, 1);
                            if (msgs.length > 0) {
                                return {
                                    ...conv,
                                    lastMessage: msgs[0].content,
                                    lastMessageAt: msgs[0].createdAt,
                                };
                            }
                        } catch (err) {
                            logger.error('Messages: failed to load last message for conversation', err instanceof Error ? err : new Error(String(err)));
                        }
                        return conv;
                    })
                );

                // Load total unread count (used to trigger badge refresh if needed)
                let unreadTotal = 0;
                try {
                    unreadTotal = await getUnreadCount(user.uid);
                } catch (err) {
                    logger.error('Messages: failed to load unread count', err instanceof Error ? err : new Error(String(err)));
                }

                // Distribute unread across conversations (best-effort: mark first conv if unread > 0)
                // This is a simple heuristic; per-conversation counts require individual queries
                const withUnread = enriched.map((conv, idx) => {
                    if (idx === 0 && unreadTotal > 0) {
                        return { ...conv, unreadCount: unreadTotal };
                    }
                    return conv;
                });

                setConversations(withUnread);
            } catch (err) {
                logger.error('Messages: failed to load co-parents', err instanceof Error ? err : new Error(String(err)));
            } finally {
                setLoading(false);
            }
        };

        loadConversations();
    }, [user]);

    const handleSelect = async (conversationId: string) => {
        setSelectedId(conversationId);

        if (isMobile) {
            setMobileOpen(false);
        }

        if (user) {
            try {
                await markAsRead(conversationId, user.uid);
                // Clear unread count on the selected conversation
                setConversations((prev) =>
                    prev.map((conv) =>
                        conv.conversationId === conversationId
                            ? { ...conv, unreadCount: 0 }
                            : conv
                    )
                );
            } catch (err) {
                logger.error('Messages: failed to mark as read', err instanceof Error ? err : new Error(String(err)));
            }
        }
    };

    const selectedConversation = conversations.find((c) => c.conversationId === selectedId);

    const conversationList = (
        <>
            <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
                <Typography variant="h6" fontWeight={700}>{t('nav.messages')}</Typography>
                <Typography variant="caption" color="text.secondary">
                    {t('messages.subtitle')}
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
                        {t('messages.noContacts')}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {t('messages.noContactsDesc')}
                    </Typography>
                    <Button
                        variant="contained"
                        size="small"
                        onClick={() => navigate('/co-parent-management')}
                    >
                        {t('messages.addCoParent')}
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

    if (!userProfile?.isPremium) {
        return (
            <Container maxWidth="lg" sx={{ py: 6, textAlign: 'center' }}>
                <LockIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h5" gutterBottom>{t('chores.premiumFeature')}</Typography>
                <Typography color="text.secondary" sx={{ mb: 3 }}>
                    {t('messages.premiumRequiredDesc')}
                </Typography>
                <Button variant="contained" size="large" onClick={() => navigate('/premium-upgrade')}>
                    {t('settings.upgradeToPremium')}
                </Button>
            </Container>
        );
    }

    return (
        <Container maxWidth="lg">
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
                        open={mobileOpen}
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
                                    <IconButton onClick={() => { setSelectedId(null); setMobileOpen(true); }}>
                                        <ArrowBackIcon />
                                    </IconButton>
                                    <Typography variant="subtitle1" fontWeight="bold" sx={{ ml: 1 }}>
                                        {selectedConversation.otherUserName}
                                    </Typography>
                                </Box>
                            )}
                            <ChatWindow
                                conversationId={selectedConversation.conversationId}
                                currentUserId={user?.uid ?? ''}
                                recipientName={selectedConversation.otherUserName}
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
                                {t('messages.selectConversation')}
                            </Typography>
                        </Box>
                    )}
                </Box>
            </Paper>
        </Box>
        </Container>
    );
};

export default Messages;
