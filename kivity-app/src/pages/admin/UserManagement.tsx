import React, { useEffect, useState, useCallback, useMemo } from 'react';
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
    TableSortLabel,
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
    Card,
} from '@mui/material';
import {
    Edit as EditIcon,
    Search as SearchIcon,
    WorkspacePremium as PremiumIcon,
    RemoveModerator as RevokePremiumIcon,
    Download as DownloadIcon,
    DeleteForever as DeleteIcon,
} from '@mui/icons-material';
import {
    getAllUsers,
    setUserRole,
    setUserPremium,
    setUserTier,
    deleteUser,
    AdminUserData,
} from '../../services/adminService';
import { tierLabel } from '../../utils/tierUtils';
import { useAuth } from '../../contexts/AuthContext';

type SortField = 'email' | 'createdAt' | 'isPremium';
type SortDirection = 'asc' | 'desc';

const UserManagement: React.FC = () => {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState<AdminUserData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [editingUser, setEditingUser] = useState<AdminUserData | null>(null);
    const [roleDialogOpen, setRoleDialogOpen] = useState(false);
    const [selectedRole, setSelectedRole] = useState<'USER' | 'ADMIN'>('USER');
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    const [revokeConfirmOpen, setRevokeConfirmOpen] = useState(false);
    const [revokeTarget, setRevokeTarget] = useState<{ userId: string; name: string } | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<{ userId: string; email: string } | null>(null);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [sortField, setSortField] = useState<SortField>('createdAt');
    const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getAllUsers();
            setUsers(data);
        } catch (err: unknown) {
            const e = err as { message?: string; details?: string };
            setError(e?.message || e?.details || 'Failed to load users. Check RLS policies and Supabase connection.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const filteredUsers = useMemo(() => {
        const term = search.toLowerCase();
        const base = term
            ? users.filter(
                u =>
                    u.email?.toLowerCase().includes(term) ||
                    u.displayName?.toLowerCase().includes(term) ||
                    u.firstName?.toLowerCase().includes(term) ||
                    u.lastName?.toLowerCase().includes(term)
            )
            : users;

        return [...base].sort((a, b) => {
            let aVal: string | number = '';
            let bVal: string | number = '';
            if (sortField === 'email') {
                aVal = a.email.toLowerCase();
                bVal = b.email.toLowerCase();
            } else if (sortField === 'createdAt') {
                aVal = new Date(a.createdAt ?? 0).getTime();
                bVal = new Date(b.createdAt ?? 0).getTime();
            } else if (sortField === 'isPremium') {
                aVal = a.isPremium ? 1 : 0;
                bVal = b.isPremium ? 1 : 0;
            }
            if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
    }, [users, search, sortField, sortDirection]);

    const handleSortClick = (field: SortField) => {
        if (sortField === field) {
            setSortDirection(d => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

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
        } catch (err: unknown) {
            const e = err as { message?: string };
            setSaveError(e?.message || 'Failed to update role.');
        } finally {
            setSaving(false);
        }
    };

    const handlePremiumToggle = async (userId: string, grant: boolean) => {
        try {
            await setUserPremium(userId, grant);
            await fetchUsers();
        } catch (err: unknown) {
            const e = err as { message?: string };
            setError(e?.message || 'Failed to update premium status.');
        }
    };

    const handleDeleteClick = (user: AdminUserData) => {
        setDeleteTarget({ userId: user.id, email: user.email });
        setDeleteConfirmOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await deleteUser(deleteTarget.userId);
            setDeleteConfirmOpen(false);
            setDeleteTarget(null);
            await fetchUsers();
        } catch (err: unknown) {
            const e = err as { message?: string };
            setError(e?.message || 'Failed to delete user.');
            setDeleteConfirmOpen(false);
        } finally {
            setDeleting(false);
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

    const handleExportCSV = () => {
        const headers = ['Email', 'Name', 'Role', 'Premium', 'Joined', 'Last Login'];
        const rows = filteredUsers.map(u => [
            u.email,
            u.displayName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || '-',
            u.role,
            u.isPremium ? 'Yes' : 'No',
            u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-NZ') : '-',
            u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString('en-NZ') : '-',
        ]);
        const csv = [headers, ...rows]
            .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
            .join('\n');
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `kivity-users-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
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

            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }} flexWrap="wrap">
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
                <Button
                    variant="outlined"
                    size="small"
                    startIcon={<DownloadIcon />}
                    onClick={handleExportCSV}
                >
                    Export CSV
                </Button>
                <Typography variant="body2" color="text.secondary">
                    {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''}
                </Typography>
            </Stack>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <>
                    {/* Mobile card view */}
                    <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
                        {filteredUsers.map((user) => (
                            <Card key={user.id} sx={{ mb: 1.5, p: 2 }}>
                                <Typography variant="subtitle2" fontWeight={600}>
                                    {displayName(user)}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">{user.email}</Typography>
                                <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                                    {user.role === 'ADMIN' && <Chip label="Admin" color="error" size="small" />}
                                    <Chip
                                        label={tierLabel((user as AdminUserData & { tier?: string }).tier, user.isPremium)}
                                        color={user.isPremium || (user as AdminUserData & { tier?: string }).tier === 'family' ? 'success' : 'default'}
                                        size="small"
                                    />
                                    <Typography variant="caption" color="text.secondary">
                                        Joined {user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-NZ', { year: 'numeric', month: 'short' }) : '-'}
                                    </Typography>
                                </Box>
                                <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        onClick={() => handleEditClick(user)}
                                    >
                                        Edit Role
                                    </Button>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        color={user.isPremium ? 'warning' : 'success'}
                                        onClick={() => {
                                            if (user.isPremium) {
                                                setRevokeTarget({ userId: user.id, name: user.displayName || user.email });
                                                setRevokeConfirmOpen(true);
                                            } else {
                                                handlePremiumToggle(user.id, true);
                                            }
                                        }}
                                    >
                                        {user.isPremium ? 'Revoke Premium' : 'Grant Premium'}
                                    </Button>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        color="error"
                                        disabled={user.id === currentUser?.uid}
                                        onClick={() => handleDeleteClick(user)}
                                    >
                                        Delete
                                    </Button>
                                </Box>
                            </Card>
                        ))}
                        {filteredUsers.length === 0 && (
                            <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                                No results match your filters
                            </Typography>
                        )}
                    </Box>

                    {/* Desktop table view */}
                    <Box sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', display: { xs: 'none', sm: 'block' } }}>
                        <Box sx={{ minWidth: 600 }}>
                            <TableContainer component={Paper}>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>
                                                <TableSortLabel
                                                    active={sortField === 'email'}
                                                    direction={sortField === 'email' ? sortDirection : 'asc'}
                                                    onClick={() => handleSortClick('email')}
                                                >
                                                    Email
                                                </TableSortLabel>
                                            </TableCell>
                                            <TableCell>Name</TableCell>
                                            <TableCell>Role</TableCell>
                                            <TableCell>
                                                <TableSortLabel
                                                    active={sortField === 'isPremium'}
                                                    direction={sortField === 'isPremium' ? sortDirection : 'asc'}
                                                    onClick={() => handleSortClick('isPremium')}
                                                >
                                                    Premium
                                                </TableSortLabel>
                                            </TableCell>
                                            <TableCell>
                                                <TableSortLabel
                                                    active={sortField === 'createdAt'}
                                                    direction={sortField === 'createdAt' ? sortDirection : 'asc'}
                                                    onClick={() => handleSortClick('createdAt')}
                                                >
                                                    Joined
                                                </TableSortLabel>
                                            </TableCell>
                                            <TableCell>Last Login</TableCell>
                                            <TableCell align="right">Actions</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredUsers.map(user => (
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
                                                    <Chip
                                                        label={tierLabel((user as AdminUserData & { tier?: string }).tier, user.isPremium)}
                                                        color={user.isPremium || (user as AdminUserData & { tier?: string }).tier === 'family' ? 'success' : 'default'}
                                                        size="small"
                                                    />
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
                                                            onClick={() => {
                                                                if (user.isPremium) {
                                                                    setRevokeTarget({ userId: user.id, name: user.displayName || user.email });
                                                                    setRevokeConfirmOpen(true);
                                                                } else {
                                                                    handlePremiumToggle(user.id, true);
                                                                }
                                                            }}
                                                        >
                                                            {user.isPremium ? (
                                                                <RevokePremiumIcon fontSize="small" />
                                                            ) : (
                                                                <PremiumIcon fontSize="small" />
                                                            )}
                                                        </IconButton>
                                                    </Tooltip>
                                                    <Tooltip title={user.id === currentUser?.uid ? 'Cannot delete your own account' : 'Delete User'}>
                                                        <span>
                                                            <IconButton
                                                                size="small"
                                                                color="error"
                                                                disabled={user.id === currentUser?.uid}
                                                                onClick={() => handleDeleteClick(user)}
                                                            >
                                                                <DeleteIcon fontSize="small" />
                                                            </IconButton>
                                                        </span>
                                                    </Tooltip>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {filteredUsers.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={7} sx={{ textAlign: 'center', py: 4 }}>
                                                    <Typography color="text.secondary">No results match your filters</Typography>
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Box>
                    </Box>
                </>
            )}

            {/* Edit Role Dialog */}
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

            {/* Delete User Confirmation Dialog */}
            <Dialog open={deleteConfirmOpen} onClose={() => !deleting && setDeleteConfirmOpen(false)} maxWidth="xs">
                <DialogTitle>Delete User</DialogTitle>
                <DialogContent>
                    <Typography>
                        Permanently delete <strong>{deleteTarget?.email}</strong>? This removes their account and all app data. This cannot be undone.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteConfirmOpen(false)} disabled={deleting}>
                        Cancel
                    </Button>
                    <Button
                        color="error"
                        variant="contained"
                        onClick={handleDeleteConfirm}
                        disabled={deleting}
                    >
                        {deleting ? 'Deleting...' : 'Delete Permanently'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Revoke Premium Confirmation Dialog */}
            <Dialog open={revokeConfirmOpen} onClose={() => setRevokeConfirmOpen(false)} maxWidth="xs">
                <DialogTitle>Revoke Premium Access</DialogTitle>
                <DialogContent>
                    <Typography>
                        Revoke premium for {revokeTarget?.name}? They will lose access immediately. This does not issue a refund — use Stripe for refunds.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setRevokeConfirmOpen(false)}>Cancel</Button>
                    <Button
                        color="error"
                        variant="contained"
                        onClick={async () => {
                            if (revokeTarget) {
                                await handlePremiumToggle(revokeTarget.userId, false);
                                setRevokeConfirmOpen(false);
                                setRevokeTarget(null);
                            }
                        }}
                    >
                        Revoke
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default UserManagement;
