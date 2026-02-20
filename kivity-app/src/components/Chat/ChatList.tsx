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

interface Conversation {
    id: string;
    name: string;
    lastMessage: string;
    timestamp: string;
    unread: number;
    avatar?: string;
}

interface ChatListProps {
    conversations: Conversation[];
    selectedId: string | null;
    onSelect: (id: string) => void;
}

const ChatList: React.FC<ChatListProps> = ({ conversations, selectedId, onSelect }) => {
    const theme = useTheme();

    return (
        <List sx={{ width: '100%', p: 0 }}>
            {conversations.map((conv) => (
                <React.Fragment key={conv.id}>
                    <ListItemButton
                        selected={selectedId === conv.id}
                        onClick={() => onSelect(conv.id)}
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
                            <Badge color="error" overlap="circular" badgeContent={conv.unread}>
                                <Avatar src={conv.avatar}>{conv.name[0]}</Avatar>
                            </Badge>
                        </ListItemAvatar>
                        <ListItemText
                            primary={
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                    <Typography fontWeight={conv.unread > 0 ? 700 : 500} variant="body1">
                                        {conv.name}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {conv.timestamp}
                                    </Typography>
                                </Box>
                            }
                            secondary={
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        fontWeight: conv.unread > 0 ? 600 : 400,
                                        color: conv.unread > 0 ? 'text.primary' : 'text.secondary'
                                    }}
                                >
                                    {conv.lastMessage}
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
