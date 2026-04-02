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

function getAvatarColor(name: string): string {
    const colors = ['#06B6D4', '#8B5CF6', '#EC4899', '#F97316', '#10B981', '#3B82F6', '#EF4444', '#F59E0B'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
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

const ChatList: React.FC<ChatListProps> = React.memo(({ conversations, selectedId, onSelect }) => {
    const theme = useTheme();

    return (
        <List sx={{ width: '100%', p: 0 }}>
            {conversations.map((conv) => {
                const isSelected = selectedId === conv.conversationId;
                const hasUnread = conv.unreadCount > 0;
                const avatarColor = getAvatarColor(conv.otherUserName);

                return (
                    <ListItemButton
                        key={conv.conversationId}
                        selected={isSelected}
                        onClick={() => onSelect(conv.conversationId)}
                        sx={{
                            py: 1.5,
                            px: 2,
                            borderLeft: isSelected
                                ? `3px solid ${avatarColor}`
                                : '3px solid transparent',
                            '&.Mui-selected': {
                                bgcolor: alpha(avatarColor, 0.08),
                                '&:hover': {
                                    bgcolor: alpha(avatarColor, 0.12),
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
                                        bgcolor: avatarColor,
                                        fontSize: '1.1rem',
                                        fontWeight: 600,
                                        boxShadow: isSelected ? `0 0 0 2px ${avatarColor}` : 'none',
                                    }}
                                >
                                    {conv.otherUserName.charAt(0).toUpperCase()}
                                </Avatar>
                                {hasUnread && (
                                    <Box
                                        sx={{
                                            position: 'absolute',
                                            top: -2,
                                            right: -2,
                                            minWidth: 18,
                                            height: 18,
                                            borderRadius: 9,
                                            bgcolor: 'error.main',
                                            border: `2px solid ${theme.palette.background.paper}`,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            px: 0.5,
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            sx={{ color: '#fff', fontWeight: 700, fontSize: '0.6rem', lineHeight: 1 }}
                                        >
                                            {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                                        </Typography>
                                    </Box>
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
                                        color={hasUnread ? 'error.main' : 'text.secondary'}
                                        fontWeight={hasUnread ? 600 : 400}
                                        sx={{ flexShrink: 0 }}
                                    >
                                        {formatConversationTime(conv.lastMessageAt)}
                                    </Typography>
                                </Box>
                            }
                            secondary={
                                <Typography
                                    variant="body2"
                                    noWrap
                                    sx={{
                                        fontWeight: hasUnread ? 600 : 400,
                                        color: hasUnread ? 'text.primary' : 'text.secondary',
                                        fontStyle: conv.lastMessage ? 'normal' : 'italic',
                                    }}
                                >
                                    {conv.lastMessage || '\u00A0'}
                                </Typography>
                            }
                        />
                    </ListItemButton>
                );
            })}
        </List>
    );
});

ChatList.displayName = 'ChatList';

export default ChatList;
