import React, { useState, useEffect, useCallback } from 'react';
import {
    Box,
    Typography,
    useTheme,
    useMediaQuery,
    CircularProgress,
    Button,
    alpha,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { PeopleAlt as PeopleIcon, Lock as LockIcon } from '@mui/icons-material';
import ChatList from '../components/Chat/ChatList';
import ChatWindow from '../components/Chat/ChatWindow';
import { getCoParents } from '../services/coParentService';
import { CoParent } from '../types/coParent';
import { ConversationSummary, Message, getConversationId } from '../types/message';
import { getMessages, markAsRead, getUnreadCountByConversation } from '../services/messageService';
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
    const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');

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
                            logger.error('Messages: failed to load last message', err instanceof Error ? err : new Error(String(err)));
                        }
                        return conv;
                    })
                );

                // Accurate per-conversation unread counts
                const convIds = enriched.map((c) => c.conversationId);
                let unreadMap: Record<string, number> = {};
                try {
                    unreadMap = await getUnreadCountByConversation(convIds, user.uid);
                } catch (err) {
                    logger.error('Messages: failed to load unread counts', err instanceof Error ? err : new Error(String(err)));
                }

                const withUnread = enriched.map((conv) => ({
                    ...conv,
                    unreadCount: unreadMap[conv.conversationId] ?? 0,
                }));

                setConversations(withUnread);
            } catch (err) {
                logger.error('Messages: failed to load conversations', err instanceof Error ? err : new Error(String(err)));
            } finally {
                setLoading(false);
            }
        };

        loadConversations();
    }, [user]);

    const handleSelect = async (conversationId: string) => {
        setSelectedId(conversationId);

        if (isMobile) {
            setMobileView('chat');
        }

        if (user) {
            try {
                await markAsRead(conversationId, user.uid);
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

    const handleBack = () => {
        setMobileView('list');
        setSelectedId(null);
    };

    const handleNewMessage = useCallback((conversationId: string, msg: Message) => {
        setConversations((prev) =>
            prev.map((conv) => {
                if (conv.conversationId !== conversationId) return conv;
                const isActive = conv.conversationId === selectedId;
                return {
                    ...conv,
                    lastMessage: msg.content,
                    lastMessageAt: msg.createdAt,
                    unreadCount: isActive ? conv.unreadCount : conv.unreadCount + 1,
                };
            })
        );
    }, [selectedId]);

    const selectedConversation = conversations.find((c) => c.conversationId === selectedId);

    const conversationList = (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}`, flexShrink: 0 }}>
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
        </Box>
    );

    if (!userProfile?.isPremium) {
        return (
            <Box sx={{ py: 6, textAlign: 'center', maxWidth: 480, mx: 'auto' }}>
                <LockIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h5" gutterBottom>{t('chores.premiumFeature')}</Typography>
                <Typography color="text.secondary" sx={{ mb: 3 }}>
                    {t('messages.premiumRequiredDesc')}
                </Typography>
                <Button variant="contained" size="large" onClick={() => navigate('/premium-upgrade')}>
                    {t('settings.upgradeToPremium')}
                </Button>
            </Box>
        );
    }

    // Mobile: full-screen stack
    if (isMobile) {
        return (
            <Box sx={{ height: 'calc(100vh - 128px)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                {mobileView === 'list' || !selectedConversation ? (
                    conversationList
                ) : (
                    <ChatWindow
                        conversationId={selectedConversation.conversationId}
                        currentUserId={user?.uid ?? ''}
                        recipientName={selectedConversation.otherUserName}
                        onBack={handleBack}
                        onNewMessage={handleNewMessage}
                    />
                )}
            </Box>
        );
    }

    // Desktop: sidebar + chat panel
    return (
        <Box
            sx={{
                height: 'calc(100vh - 100px)',
                display: 'flex',
                overflow: 'hidden',
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: 3,
                bgcolor: theme.palette.background.paper,
            }}
        >
            {/* Sidebar */}
            <Box
                sx={{
                    width: 300,
                    borderRight: `1px solid ${theme.palette.divider}`,
                    display: 'flex',
                    flexDirection: 'column',
                    flexShrink: 0,
                }}
            >
                {conversationList}
            </Box>

            {/* Chat Area */}
            <Box
                sx={{
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    bgcolor: theme.palette.background.default,
                }}
            >
                {selectedConversation ? (
                    <ChatWindow
                        conversationId={selectedConversation.conversationId}
                        currentUserId={user?.uid ?? ''}
                        recipientName={selectedConversation.otherUserName}
                        onNewMessage={handleNewMessage}
                    />
                ) : (
                    <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '100%',
                        opacity: 0.5,
                    }}>
                        <Typography variant="h5" color="text.secondary">
                            {t('messages.selectConversation')}
                        </Typography>
                    </Box>
                )}
            </Box>
        </Box>
    );
};

export default Messages;
