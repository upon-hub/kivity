import React from 'react';
import {
    List,
    ListItemButton,
    ListItemAvatar,
    Avatar,
    ListItemText,
    Typography,
    Box,
    useTheme,
    alpha,
} from '@mui/material';
import { ConversationSummary } from '../../types/message';

interface ChatListProps {
    conversations: ConversationSummary[];
    selectedId: string | null;
    onSelect: (conversationId: string) => void;
}

function formatConversationTime(lastMessageAt: string): string {
    if (!lastMessageAt) return '';
    try {
        const msgDate = new Date(lastMessageAt);
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfMsgDay = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate());
        const daysDiff = Math.round((startOfToday.getTime() - startOfMsgDay.getTime()) / 86400000);

        if (daysDiff === 0) {
            return msgDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        if (daysDiff < 7) {
            return msgDate.toLocaleDateString([], { weekday: 'short' });
        }
        return msgDate.toLocaleDateString([], { day: '2-digit', month: '2-digit' });
    } catch {
        return '';
    }
}

const ChatList: React.FC<ChatListProps> = ({ conversations, selectedId, onSelect }) => {
    const theme = useTheme();

    return (
        <List sx={{ width: '100%', p: 0 }}>
            {conversations.map((conv) => {
                const isSelected = selectedId === conv.conversationId;
                const hasUnread = conv.unreadCount > 0;

                return (
                    <ListItemButton
                        key={conv.conversationId}
                        selected={isSelected}
                        onClick={() => onSelect(conv.conversationId)}
                        sx={{
                            py: 1.5,
                            px: 2,
                            borderLeft: isSelected
                                ? `3px solid ${theme.palette.primary.main}`
                                : '3px solid transparent',
                            '&.Mui-selected': {
                                bgcolor: alpha(theme.palette.primary.main, 0.08),
                                '&:hover': {
                                    bgcolor: alpha(theme.palette.primary.main, 0.12),
                                },
                            },
                            '&:hover': {
                                bgcolor: alpha(theme.palette.action.hover, 0.5),
                            },
                        }}
                    >
                        <ListItemAvatar sx={{ minWidth: 56 }}>
                            <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                                <Avatar
                                    src={conv.avatar}
                                    sx={{
                                        width: 44,
                                        height: 44,
                                        bgcolor: theme.palette.primary.main,
                                        fontSize: '1.1rem',
                                        fontWeight: 600,
                                    }}
                                >
                                    {conv.otherUserName.charAt(0).toUpperCase()}
                                </Avatar>
                                {hasUnread && (
                                    <Box
                                        sx={{
                                            position: 'absolute',
                                            bottom: 0,
                                            right: 0,
                                            width: 12,
                                            height: 12,
                                            borderRadius: '50%',
                                            bgcolor: 'success.main',
                                            border: `2px solid ${theme.palette.background.paper}`,
                                        }}
                                    />
                                )}
                            </Box>
                        </ListItemAvatar>
                        <ListItemText
                            disableTypography
                            primary={
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 0.25 }}>
                                    <Typography
                                        variant="body1"
                                        fontWeight={hasUnread ? 700 : 500}
                                        noWrap
                                        sx={{ flex: 1, mr: 1 }}
                                    >
                                        {conv.otherUserName}
                                    </Typography>
                                    <Typography
                                        variant="caption"
                                        color={hasUnread ? 'success.main' : 'text.secondary'}
                                        fontWeight={hasUnread ? 600 : 400}
                                        sx={{ flexShrink: 0 }}
                                    >
                                        {formatConversationTime(conv.lastMessageAt)}
                                    </Typography>
                                </Box>
                            }
                            secondary={
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Typography
                                        variant="body2"
                                        noWrap
                                        sx={{
                                            flex: 1,
                                            mr: 1,
                                            fontWeight: hasUnread ? 600 : 400,
                                            color: hasUnread ? 'text.primary' : 'text.secondary',
                                            fontStyle: conv.lastMessage ? 'normal' : 'italic',
                                        }}
                                    >
                                        {conv.lastMessage || '\u00A0'}
                                    </Typography>
                                    {hasUnread && (
                                        <Box
                                            sx={{
                                                minWidth: 20,
                                                height: 20,
                                                borderRadius: 10,
                                                bgcolor: 'success.main',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                px: 0.75,
                                            }}
                                        >
                                            <Typography
                                                variant="caption"
                                                sx={{ color: '#fff', fontWeight: 700, fontSize: '0.65rem', lineHeight: 1 }}
                                            >
                                                {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                                            </Typography>
                                        </Box>
                                    )}
                                </Box>
                            }
                        />
                    </ListItemButton>
                );
            })}
        </List>
    );
};

export default ChatList;
