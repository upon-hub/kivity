import React from 'react';
import {
    List,
    ListItemButton,
    ListItemAvatar,
    Avatar,
    ListItemText,
    Typography,
    Badge,
    useTheme,
    alpha,
    Box,
} from '@mui/material';
import { ConversationSummary } from '../../types/message';

interface ChatListProps {
    conversations: ConversationSummary[];
    selectedId: string | null;
    onSelect: (conversationId: string) => void;
}

function formatTime(lastMessageAt: string): string {
    if (!lastMessageAt) return '';
    try {
        return new Date(lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
        return '';
    }
}

const ChatList: React.FC<ChatListProps> = ({ conversations, selectedId, onSelect }) => {
    const theme = useTheme();

    return (
        <List sx={{ width: '100%', p: 0 }}>
            {conversations.map((conv) => (
                <React.Fragment key={conv.conversationId}>
                    <ListItemButton
                        selected={selectedId === conv.conversationId}
                        onClick={() => onSelect(conv.conversationId)}
                        sx={{
                            p: 2,
                            '&.Mui-selected': {
                                bgcolor: alpha(theme.palette.primary.main, 0.1),
                                borderLeft: `4px solid ${theme.palette.primary.main}`,
                                '&:hover': {
                                    bgcolor: alpha(theme.palette.primary.main, 0.15),
                                },
                            },
                            '&:hover': {
                                bgcolor: alpha(theme.palette.action.hover, 0.5),
                            },
                        }}
                    >
                        <ListItemAvatar>
                            <Badge
                                color="error"
                                overlap="circular"
                                badgeContent={conv.unreadCount}
                                invisible={conv.unreadCount === 0}
                            >
                                <Avatar src={conv.avatar}>
                                    {conv.otherUserName.charAt(0).toUpperCase()}
                                </Avatar>
                            </Badge>
                        </ListItemAvatar>
                        <ListItemText
                            primary={
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                    <Typography
                                        fontWeight={conv.unreadCount > 0 ? 700 : 500}
                                        variant="body1"
                                        noWrap
                                        sx={{ flex: 1, mr: 1 }}
                                    >
                                        {conv.otherUserName}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                                        {formatTime(conv.lastMessageAt)}
                                    </Typography>
                                </Box>
                            }
                            secondary={
                                <Typography
                                    variant="body2"
                                    sx={{
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        fontWeight: conv.unreadCount > 0 ? 600 : 400,
                                        color: conv.unreadCount > 0 ? 'text.primary' : 'text.secondary',
                                    }}
                                >
                                    {conv.lastMessage || '\u00A0'}
                                </Typography>
                            }
                        />
                    </ListItemButton>
                </React.Fragment>
            ))}
        </List>
    );
};

export default ChatList;
