import React, { useState, useEffect, useRef } from 'react';
import {
    Box,
    Paper,
    Typography,
    TextField,
    IconButton,
    Avatar,
    Divider,
    List,
    ListItem,
    ListItemText,
    ListItemAvatar,
    useTheme,
    alpha,
} from '@mui/material';
import { Send as SendIcon, MoreVert as MoreVertIcon } from '@mui/icons-material';

interface Message {
    id: string;
    senderId: string;
    text: string;
    timestamp: Date;
}

interface ChatWindowProps {
    conversationId: string;
    recipientName: string;
    recipientAvatar?: string;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ conversationId, recipientName, recipientAvatar }) => {
    const theme = useTheme();
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const scrollRef = useRef<HTMLDivElement>(null);

    // Mock initial messages
    useEffect(() => {
        setMessages([
            { id: '1', senderId: 'other', text: 'Hey! Are you free to pick up Emma today?', timestamp: new Date(Date.now() - 3600000) },
            { id: '2', senderId: 'me', text: 'Yes, no problem. I\'ll leave work at 4.', timestamp: new Date(Date.now() - 1800000) },
        ]);
    }, [conversationId]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = () => {
        if (!newMessage.trim()) return;
        const msg: Message = {
            id: Date.now().toString(),
            senderId: 'me',
            text: newMessage,
            timestamp: new Date(),
        };
        setMessages([...messages, msg]);
        setNewMessage('');
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Header */}
            <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar src={recipientAvatar}>{recipientName[0]}</Avatar>
                    <Typography variant="h6" fontWeight={600}>{recipientName}</Typography>
                </Box>
                <IconButton>
                    <MoreVertIcon />
                </IconButton>
            </Box>

            {/* Messages */}
            <Box
                ref={scrollRef}
                sx={{
                    flexGrow: 1,
                    overflowY: 'auto',
                    p: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                    bgcolor: alpha(theme.palette.background.default, 0.5)
                }}
            >
                {messages.map((msg) => {
                    const isMe = msg.senderId === 'me';
                    return (
                        <Box
                            key={msg.id}
                            sx={{
                                alignSelf: isMe ? 'flex-end' : 'flex-start',
                                maxWidth: '70%',
                                bgcolor: isMe ? theme.palette.primary.main : theme.palette.background.paper,
                                color: isMe ? 'white' : 'text.primary',
                                p: 2,
                                borderRadius: 2,
                                boxShadow: theme.shadows[1],
                                borderBottomRightRadius: isMe ? 0 : 2,
                                borderBottomLeftRadius: isMe ? 2 : 0,
                            }}
                        >
                            <Typography variant="body1">{msg.text}</Typography>
                            <Typography variant="caption" sx={{ opacity: 0.7, display: 'block', textAlign: 'right', mt: 0.5 }}>
                                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </Typography>
                        </Box>
                    );
                })}
            </Box>

            {/* Input */}
            <Box sx={{ p: 2, bgcolor: theme.palette.background.paper, borderTop: `1px solid ${theme.palette.divider}` }}>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <TextField
                        fullWidth
                        placeholder="Type a message..."
                        value={newMessage}
                        variant="outlined"
                        size="small"
                        multiline
                        maxRows={4}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        sx={{
                            '& .MuiOutlinedInput-root': {
                                borderRadius: 3
                            }
                        }}
                    />
                    <IconButton color="primary" onClick={handleSend} disabled={!newMessage.trim()}>
                        <SendIcon />
                    </IconButton>
                </Box>
            </Box>
        </Box>
    );
};

export default ChatWindow;
