import React from 'react';
import {
    Box,
    Typography,
    TextField,
    IconButton,
    Avatar,
    Tooltip,
    useTheme,
    alpha,
} from '@mui/material';
import {
    Send as SendIcon,
    ChatBubbleOutline as ChatBubbleIcon,
    MoreVert as MoreVertIcon,
} from '@mui/icons-material';

interface ChatWindowProps {
    conversationId: string;
    recipientName: string;
    recipientAvatar?: string;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ conversationId, recipientName, recipientAvatar }) => {
    const theme = useTheme();

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Header */}
            <Box sx={{
                p: 2,
                borderBottom: `1px solid ${theme.palette.divider}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                bgcolor: theme.palette.background.paper,
            }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar
                        src={recipientAvatar}
                        sx={{ bgcolor: theme.palette.primary.main }}
                    >
                        {recipientName[0]}
                    </Avatar>
                    <Box>
                        <Typography variant="h6" fontWeight={600} lineHeight={1.2}>
                            {recipientName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            Co-parent
                        </Typography>
                    </Box>
                </Box>
                <IconButton size="small">
                    <MoreVertIcon />
                </IconButton>
            </Box>

            {/* Coming Soon Body */}
            <Box sx={{
                flexGrow: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                p: 4,
                gap: 2,
                bgcolor: alpha(theme.palette.background.default, 0.5),
                textAlign: 'center',
            }}>
                <Box sx={{
                    width: 80,
                    height: 80,
                    borderRadius: '50%',
                    bgcolor: alpha(theme.palette.primary.main, 0.1),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mb: 1,
                }}>
                    <ChatBubbleIcon sx={{ fontSize: 36, color: alpha(theme.palette.primary.main, 0.6) }} />
                </Box>

                <Typography variant="h6" fontWeight={700} color="text.primary">
                    Family Messaging — Coming Soon
                </Typography>

                <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 340 }}>
                    Real-time messaging with <strong>{recipientName}</strong> is on the way.
                    In the meantime, coordinate through shared Activities and the Co-Parents page.
                </Typography>
            </Box>

            {/* Disabled Input */}
            <Box sx={{
                p: 2,
                bgcolor: theme.palette.background.paper,
                borderTop: `1px solid ${theme.palette.divider}`,
            }}>
                <Tooltip title="Messaging is not yet available" placement="top">
                    <Box sx={{ display: 'flex', gap: 1 }}>
                        <TextField
                            fullWidth
                            placeholder="Messaging coming soon..."
                            disabled
                            variant="outlined"
                            size="small"
                            sx={{
                                '& .MuiOutlinedInput-root': { borderRadius: 3 },
                            }}
                        />
                        <IconButton color="primary" disabled>
                            <SendIcon />
                        </IconButton>
                    </Box>
                </Tooltip>
            </Box>
        </Box>
    );
};

export default ChatWindow;
