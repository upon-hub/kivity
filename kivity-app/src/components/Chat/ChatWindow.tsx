import React, { useState, useEffect, useRef } from 'react';
import {
    Box,
    Typography,
    TextField,
    IconButton,
    Avatar,
    useTheme,
    alpha,
    CircularProgress,
    Alert,
} from '@mui/material';
import {
    Send as SendIcon,
    MoreVert as MoreVertIcon,
} from '@mui/icons-material';
import { Message } from '../../types/message';
import {
    getMessages,
    sendMessage,
    subscribeToMessages,
    markAsRead,
} from '../../services/messageService';
import { useLanguage } from '../../contexts/LanguageContext';

interface ChatWindowProps {
    conversationId: string;
    currentUserId: string;
    recipientName: string;
    recipientAvatar?: string;
}

function deriveRecipientId(conversationId: string, currentUserId: string): string {
    const parts = conversationId.split('_');
    return parts.find((part) => part !== currentUserId) ?? '';
}

function formatTimestamp(createdAt: string): string {
    try {
        return new Date(createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
        return '';
    }
}

const ChatWindow: React.FC<ChatWindowProps> = ({
    conversationId,
    currentUserId,
    recipientName,
    recipientAvatar,
}) => {
    const theme = useTheme();
    const { t } = useLanguage();
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const bottomRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!conversationId) return;

        setMessages([]);
        setError(null);

        getMessages(conversationId).then(setMessages);

        const unsubscribe = subscribeToMessages(conversationId, setMessages);

        markAsRead(conversationId, currentUserId).catch(() => {
            // Non-critical — swallow silently
        });

        return () => {
            unsubscribe();
        };
    }, [conversationId, currentUserId]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        const trimmed = input.trim();
        if (!trimmed || sending) return;

        const recipientId = deriveRecipientId(conversationId, currentUserId);
        if (!recipientId) return;

        const optimistic: Message = {
            id: `optimistic-${Date.now()}`,
            conversationId,
            senderId: currentUserId,
            recipientId,
            content: trimmed,
            readAt: null,
            isDeleted: false,
            createdAt: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, optimistic]);
        setInput('');
        setSending(true);
        setError(null);

        try {
            await sendMessage(currentUserId, recipientId, trimmed);
            // Real message will arrive via subscription and replace state
        } catch (err) {
            setError(t('chat.sendError'));
            // Remove optimistic entry on failure
            setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
            setInput(trimmed);
        } finally {
            setSending(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Header */}
            <Box
                sx={{
                    p: 2,
                    borderBottom: `1px solid ${theme.palette.divider}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    bgcolor: theme.palette.background.paper,
                    flexShrink: 0,
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar src={recipientAvatar} sx={{ bgcolor: theme.palette.primary.main }}>
                        {recipientName.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box>
                        <Typography variant="h6" fontWeight={600} lineHeight={1.2}>
                            {recipientName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {t('chat.coParent')}
                        </Typography>
                    </Box>
                </Box>
                <IconButton size="small">
                    <MoreVertIcon />
                </IconButton>
            </Box>

            {/* Message List */}
            <Box
                sx={{
                    flexGrow: 1,
                    overflowY: 'auto',
                    p: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                    bgcolor: alpha(theme.palette.background.default, 0.5),
                }}
            >
                {messages.length === 0 ? (
                    <Box
                        sx={{
                            flexGrow: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Typography variant="body2" color="text.secondary">
                            {t('chat.noMessages')}
                        </Typography>
                    </Box>
                ) : (
                    messages.map((msg) => {
                        const isOwn = msg.senderId === currentUserId;
                        return (
                            <Box
                                key={msg.id}
                                sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: isOwn ? 'flex-end' : 'flex-start',
                                }}
                            >
                                <Box
                                    sx={{
                                        maxWidth: '70%',
                                        px: 2,
                                        py: 1,
                                        bgcolor: isOwn
                                            ? theme.palette.primary.main
                                            : theme.palette.background.paper,
                                        color: isOwn ? '#ffffff' : theme.palette.text.primary,
                                        border: isOwn
                                            ? 'none'
                                            : `1px solid ${theme.palette.divider}`,
                                        borderRadius: isOwn
                                            ? '18px 18px 4px 18px'
                                            : '18px 18px 18px 4px',
                                        wordBreak: 'break-word',
                                    }}
                                >
                                    <Typography variant="body2">{msg.content}</Typography>
                                </Box>
                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{ mt: 0.25, px: 0.5 }}
                                >
                                    {formatTimestamp(msg.createdAt)}
                                </Typography>
                            </Box>
                        );
                    })
                )}
                <div ref={bottomRef} />
            </Box>

            {/* Error Banner */}
            {error && (
                <Alert severity="error" onClose={() => setError(null)} sx={{ mx: 2, mb: 1, flexShrink: 0 }}>
                    {error}
                </Alert>
            )}

            {/* Input Area */}
            <Box
                sx={{
                    p: 2,
                    bgcolor: theme.palette.background.paper,
                    borderTop: `1px solid ${theme.palette.divider}`,
                    display: 'flex',
                    gap: 1,
                    flexShrink: 0,
                }}
            >
                <TextField
                    fullWidth
                    placeholder={t('chat.placeholder')}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    variant="outlined"
                    size="small"
                    multiline
                    maxRows={4}
                    disabled={sending}
                    sx={{
                        '& .MuiOutlinedInput-root': { borderRadius: 3 },
                    }}
                />
                <IconButton
                    color="primary"
                    onClick={handleSend}
                    disabled={sending || input.trim() === ''}
                    sx={{ alignSelf: 'flex-end' }}
                >
                    {sending ? <CircularProgress size={20} /> : <SendIcon />}
                </IconButton>
            </Box>
        </Box>
    );
};

export default ChatWindow;
