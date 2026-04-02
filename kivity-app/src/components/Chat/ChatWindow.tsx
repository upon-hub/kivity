import React, { useState, useEffect, useRef } from 'react';
import {
    Box,
    Typography,
    TextField,
    IconButton,
    Avatar,
    useTheme,
    alpha,
    Alert,
    Skeleton,
} from '@mui/material';
import {
    Send as SendIcon,
    ArrowBack as ArrowBackIcon,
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
    onBack?: () => void;
    onNewMessage?: (conversationId: string, msg: Message) => void;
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

function isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear()
        && a.getMonth() === b.getMonth()
        && a.getDate() === b.getDate();
}

function getSeparatorLabel(date: Date, today: Date, todayLabel: string, yesterdayLabel: string): string {
    if (isSameDay(date, today)) return todayLabel;
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    if (isSameDay(date, yesterday)) return yesterdayLabel;
    return date.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' });
}

const LoadingSkeleton: React.FC = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, p: 2 }}>
        {[...Array(4)].map((_, i) => (
            <Box
                key={i}
                sx={{
                    display: 'flex',
                    justifyContent: i % 2 === 0 ? 'flex-start' : 'flex-end',
                }}
            >
                <Skeleton
                    variant="rounded"
                    width={`${40 + (i * 17) % 30}%`}
                    height={40}
                    sx={{ borderRadius: '18px' }}
                />
            </Box>
        ))}
    </Box>
);

const ChatWindow: React.FC<ChatWindowProps> = ({
    conversationId,
    currentUserId,
    recipientName,
    recipientAvatar,
    onBack,
    onNewMessage,
}) => {
    const theme = useTheme();
    const { t } = useLanguage();
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const bottomRef = useRef<HTMLDivElement | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    // Keep onNewMessage in a ref so it never triggers subscription re-creation
    const onNewMessageRef = useRef(onNewMessage);
    useEffect(() => {
        onNewMessageRef.current = onNewMessage;
    }, [onNewMessage]);

    useEffect(() => {
        if (!conversationId) return;

        setMessages([]);
        setError(null);
        setLoading(true);

        getMessages(conversationId).then((msgs) => {
            setMessages(msgs);
            setLoading(false);
        }).catch(() => {
            setLoading(false);
        });

        const unsubscribe = subscribeToMessages(
            conversationId,
            (msg: Message) => {
                setMessages((prev) => {
                    const withoutOptimistic = prev.filter(
                        (m) => !(
                            m.id.startsWith('optimistic')
                            && m.content === msg.content
                            && m.senderId === msg.senderId
                        )
                    );
                    if (withoutOptimistic.some((m) => m.id === msg.id)) return withoutOptimistic;
                    return [...withoutOptimistic, msg];
                });
                onNewMessageRef.current?.(conversationId, msg);
            },
            (msg: Message) => {
                setMessages((prev) => prev.map((m) => m.id === msg.id ? msg : m));
            }
        );

        markAsRead(conversationId, currentUserId).catch(() => {
            // Non-critical
        });

        return () => {
            unsubscribe();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [conversationId, currentUserId]);

    useEffect(() => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
        }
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
        } catch (err) {
            setError(t('chat.sendError'));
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

    const today = new Date();
    const todayLabel = t('chat.today');
    const yesterdayLabel = t('chat.yesterday');

    // Build message list with date separators
    const renderMessages = () => {
        const elements: React.ReactNode[] = [];
        let lastDate: Date | null = null;

        messages.forEach((msg) => {
            const msgDate = new Date(msg.createdAt);
            if (!lastDate || !isSameDay(msgDate, lastDate)) {
                const label = getSeparatorLabel(msgDate, today, todayLabel, yesterdayLabel);
                elements.push(
                    <Box
                        key={`sep-${msg.id}`}
                        sx={{ display: 'flex', alignItems: 'center', my: 1.5, mx: 1 }}
                    >
                        <Box sx={{ flex: 1, height: '1px', bgcolor: theme.palette.divider }} />
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ mx: 1.5, whiteSpace: 'nowrap', userSelect: 'none' }}
                        >
                            {label}
                        </Typography>
                        <Box sx={{ flex: 1, height: '1px', bgcolor: theme.palette.divider }} />
                    </Box>
                );
                lastDate = msgDate;
            }

            const isOwn = msg.senderId === currentUserId;
            const isOptimistic = msg.id.startsWith('optimistic');

            elements.push(
                <Box
                    key={msg.id}
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isOwn ? 'flex-end' : 'flex-start',
                        opacity: isOptimistic ? 0.7 : 1,
                    }}
                >
                    <Box
                        sx={{
                            maxWidth: '72%',
                            px: 1.75,
                            py: 1,
                            bgcolor: isOwn
                                ? theme.palette.primary.main
                                : theme.palette.mode === 'dark'
                                    ? theme.palette.grey[800]
                                    : theme.palette.grey[100],
                            color: isOwn ? '#ffffff' : theme.palette.text.primary,
                            borderRadius: isOwn
                                ? '18px 18px 4px 18px'
                                : '18px 18px 18px 4px',
                            wordBreak: 'break-word',
                        }}
                    >
                        <Typography variant="body2">{msg.content}</Typography>
                    </Box>
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.5,
                            mt: 0.25,
                            px: 0.5,
                        }}
                    >
                        <Typography variant="caption" color="text.secondary">
                            {formatTimestamp(msg.createdAt)}
                        </Typography>
                        {isOwn && !isOptimistic && (
                            <Typography
                                variant="caption"
                                sx={{
                                    color: msg.readAt ? theme.palette.primary.main : 'text.disabled',
                                    fontWeight: 600,
                                    fontSize: '0.65rem',
                                    letterSpacing: '-0.5px',
                                }}
                            >
                                {msg.readAt ? '✓✓' : '✓'}
                            </Typography>
                        )}
                    </Box>
                </Box>
            );
        });

        return elements;
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Header */}
            <Box
                sx={{
                    px: 1.5,
                    py: 1,
                    borderBottom: `1px solid ${theme.palette.divider}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    bgcolor: theme.palette.background.paper,
                    flexShrink: 0,
                    minHeight: 56,
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {onBack && (
                        <IconButton size="small" onClick={onBack} sx={{ mr: 0.5 }}>
                            <ArrowBackIcon />
                        </IconButton>
                    )}
                    <Avatar
                        src={recipientAvatar}
                        sx={{ width: 36, height: 36, bgcolor: theme.palette.primary.main, fontSize: '0.9rem' }}
                    >
                        {recipientName.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box>
                        <Typography variant="subtitle1" fontWeight={600} lineHeight={1.2}>
                            {recipientName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {t('chat.coParent')}
                        </Typography>
                    </Box>
                </Box>
            </Box>

            {/* Message List */}
            <Box
                ref={scrollContainerRef}
                sx={{
                    flexGrow: 1,
                    overflowY: 'auto',
                    p: 1.5,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0.75,
                    bgcolor: alpha(theme.palette.background.default, 0.5),
                }}
            >
                {loading ? (
                    <LoadingSkeleton />
                ) : messages.length === 0 ? (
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
                    renderMessages()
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
                    px: 2,
                    py: 1.5,
                    bgcolor: theme.palette.background.paper,
                    borderTop: `1px solid ${theme.palette.divider}`,
                    display: 'flex',
                    alignItems: 'flex-end',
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
                        '& .MuiOutlinedInput-root': {
                            borderRadius: '24px',
                            px: 1.5,
                        },
                    }}
                />
                <IconButton
                    color="primary"
                    onClick={handleSend}
                    disabled={sending || input.trim() === ''}
                    sx={{
                        bgcolor: sending || input.trim() === ''
                            ? alpha(theme.palette.primary.main, 0.12)
                            : theme.palette.primary.main,
                        color: sending || input.trim() === '' ? 'primary.main' : '#fff',
                        width: 38,
                        height: 38,
                        flexShrink: 0,
                        '&:hover': {
                            bgcolor: alpha(theme.palette.primary.main, 0.85),
                            color: '#fff',
                        },
                        '&.Mui-disabled': {
                            bgcolor: alpha(theme.palette.primary.main, 0.12),
                            color: alpha(theme.palette.primary.main, 0.4),
                        },
                    }}
                >
                    <SendIcon sx={{ fontSize: 18 }} />
                </IconButton>
            </Box>
        </Box>
    );
};

export default ChatWindow;
