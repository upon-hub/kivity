import React, { useEffect, useState, useCallback } from 'react';
import {
    Box,
    Paper,
    Typography,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Button,
    Chip,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    DialogActions,
    TextField,
    InputAdornment,
    Alert,
    CircularProgress,
    Tooltip,
    Stack,
} from '@mui/material';
import {
    Edit as EditIcon,
    Search as SearchIcon,
    WorkspacePremium as PremiumIcon,
    RemoveModerator as RevokePremiumIcon,
} from '@mui/icons-material';
import {
    getAllUsers,
    setUserRole,
    setUserPremium,
    AdminUserData,
} from '../../services/adminService';

const UserManagement: React.FC = () => {
    const [users, setUsers] = useState<AdminUserData[]>([]);
    const [filtered, setFiltered] = useState<AdminUserData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [editingUser, setEditingUser] = useState<AdminUserData | null>(null);
    const [roleDialogOpen, setRoleDialogOpen] = useState(false);
    const [selectedRole, setSelectedRole] = useState<'USER' | 'ADMIN'>('USER');
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getAllUsers();
            setUsers(data);
            setFiltered(data);
        } catch (err: any) {
            setError(err?.message || err?.details || 'Failed to load users. Check RLS policies and Supabase connection.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    useEffect(() => {
        const term = search.toLowerCase();
        if (!term) {
            setFiltered(users);
        } else {
            setFiltered(
                users.filter(
                    u =>
                        u.email?.toLowerCase().includes(term) ||
                        u.displayName?.toLowerCase().includes(term) ||
                        u.firstName?.toLowerCase().includes(term) ||
                        u.lastName?.toLowerCase().includes(term)
                )
            );
        }
    }, [search, users]);

    const handleEditClick = (user: AdminUserData) => {
        setEditingUser(user);
        setSelectedRole(user.role || 'USER');
        setSaveError(null);
        setRoleDialogOpen(true);
    };

    const handleSaveRole = async () => {
        if (!editingUser?.id) return;
        setSaving(true);
        setSaveError(null);
        try {
            await setUserRole(editingUser.id, selectedRole);
            setRoleDialogOpen(false);
            await fetchUsers();
        } catch (err: any) {
            setSaveError(err?.message || 'Failed to update role.');
        } finally {
            setSaving(false);
        }
    };

    const handleTogglePremium = async (user: AdminUserData) => {
        try {
            await setUserPremium(user.id, !user.isPremium);
            await fetchUsers();
        } catch (err: any) {
            setError(err?.message || 'Failed to update premium status.');
        }
    };

    const formatDate = (d?: string | null) => {
        if (!d) return '-';
        return new Date(d).toLocaleDateString('en-NZ', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    const displayName = (u: AdminUserData) => {
        if (u.displayName) return u.displayName;
        const name = `${u.firstName || ''} ${u.lastName || ''}`.trim();
        return name || '-';
    };

    return (
        <Box>
            <Typography variant="h5" gutterBottom>
                User Management
            </Typography>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
                <TextField
                    size="small"
                    placeholder="Search by email or name..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon fontSize="small" />
                            </InputAdornment>
                        ),
                    }}
                    sx={{ minWidth: 300 }}
                />
                <Button variant="outlined" size="small" onClick={fetchUsers} disabled={loading}>
                    Refresh
                </Button>
                <Typography variant="body2" color="text.secondary">
                    {filtered.length} user{filtered.length !== 1 ? 's' : ''}
                </Typography>
            </Stack>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <TableContainer component={Paper}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Email</TableCell>
                                <TableCell>Name</TableCell>
                                <TableCell>Role</TableCell>
                                <TableCell>Premium</TableCell>
                                <TableCell>Joined</TableCell>
                                <TableCell>Last Login</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filtered.map(user => (
                                <TableRow key={user.id} hover>
                                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                                        {user.email}
                                    </TableCell>
                                    <TableCell>{displayName(user)}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={user.role || 'USER'}
                                            color={user.role === 'ADMIN' ? 'error' : 'default'}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        {user.isPremium ? (
                                            <Chip label="Premium" color="success" size="small" />
                                        ) : (
                                            <Typography variant="caption" color="text.secondary">
                                                Free
                                            </Typography>
                                        )}
                                    </TableCell>
                                    <TableCell>{formatDate(user.createdAt)}</TableCell>
                                    <TableCell>{formatDate(user.lastLoginAt)}</TableCell>
                                    <TableCell align="right">
                                        <Tooltip title="Edit Role">
                                            <IconButton size="small" onClick={() => handleEditClick(user)}>
                                                <EditIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title={user.isPremium ? 'Revoke Premium' : 'Grant Premium'}>
                                            <IconButton
                                                size="small"
                                                color={user.isPremium ? 'warning' : 'success'}
                                                onClick={() => handleTogglePremium(user)}
                                            >
                                                {user.isPremium ? (
                                                    <RevokePremiumIcon fontSize="small" />
                                                ) : (
                                                    <PremiumIcon fontSize="small" />
                                                )}
                                            </IconButton>
                                        </Tooltip>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {filtered.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                        No users found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            <Dialog open={roleDialogOpen} onClose={() => setRoleDialogOpen(false)}>
                <DialogTitle>Update User Role</DialogTitle>
                <DialogContent sx={{ minWidth: 320, pt: 2 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {editingUser?.email}
                    </Typography>
                    {saveError && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {saveError}
                        </Alert>
                    )}
                    <FormControl fullWidth>
                        <InputLabel>Role</InputLabel>
                        <Select
                            value={selectedRole}
                            label="Role"
                            onChange={e => setSelectedRole(e.target.value as 'USER' | 'ADMIN')}
                        >
                            <MenuItem value="USER">User</MenuItem>
                            <MenuItem value="ADMIN">Admin</MenuItem>
                        </Select>
                    </FormControl>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setRoleDialogOpen(false)} disabled={saving}>
                        Cancel
                    </Button>
                    <Button variant="contained" onClick={handleSaveRole} disabled={saving}>
                        {saving ? 'Saving...' : 'Save'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default UserManagement;
