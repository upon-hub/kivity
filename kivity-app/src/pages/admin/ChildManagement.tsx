import React, { useEffect, useState, useCallback } from 'react';
import {
    Box,
    Typography,
    TextField,
    InputAdornment,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    IconButton,
    Tooltip,
    Alert,
    LinearProgress,
    Card,
    CardContent,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    useMediaQuery,
    useTheme,
    Chip,
} from '@mui/material';
import {
    Search as SearchIcon,
    DeleteForever as DeleteIcon,
    ChildCare as ChildIcon,
} from '@mui/icons-material';
import { getAllChildren, adminDeleteChildProfile, AdminChildData } from '../../services/adminService';

const ChildManagement: React.FC = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const [children, setChildren] = useState<AdminChildData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');

    const [deleteTarget, setDeleteTarget] = useState<AdminChildData | null>(null);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const fetchChildren = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getAllChildren();
            setChildren(data);
        } catch (err: unknown) {
            const e = err as { message?: string };
            setError(e?.message || 'Failed to load children.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchChildren();
    }, [fetchChildren]);

    const filtered = children.filter(c => {
        if (!search) return true;
        const q = search.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.parentEmail.toLowerCase().includes(q);
    });

    const handleDeleteClick = (child: AdminChildData) => {
        setDeleteTarget(child);
        setDeleteConfirmOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await adminDeleteChildProfile(deleteTarget.id);
            setDeleteConfirmOpen(false);
            setDeleteTarget(null);
            await fetchChildren();
        } catch (err: unknown) {
            const e = err as { message?: string };
            setError(e?.message || 'Failed to delete child profile.');
            setDeleteConfirmOpen(false);
        } finally {
            setDeleting(false);
        }
    };

    const formatDate = (d?: string | null) => {
        if (!d) return '—';
        return new Date(d).toLocaleDateString('en-NZ', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h5" fontWeight="bold">
                    Child Management
                </Typography>
                <Chip
                    icon={<ChildIcon />}
                    label={`${filtered.length} child${filtered.length !== 1 ? 'ren' : ''}`}
                    color="primary"
                    variant="outlined"
                />
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

            <TextField
                fullWidth
                placeholder="Search by child name or parent email..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                sx={{ mb: 2 }}
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <SearchIcon />
                        </InputAdornment>
                    ),
                }}
            />

            {loading ? (
                <LinearProgress />
            ) : isMobile ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {filtered.map(child => (
                        <Card key={child.id} variant="outlined">
                            <CardContent>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <Box>
                                        <Typography variant="subtitle1" fontWeight="bold">{child.name}</Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {child.age ? `Age ${child.age}` : 'Age unknown'}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            Parent: {child.parentEmail}
                                        </Typography>
                                        <Typography variant="caption" color="text.disabled">
                                            Created: {formatDate(child.createdAt)}
                                        </Typography>
                                    </Box>
                                </Box>
                                <Box sx={{ mt: 1.5 }}>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        color="error"
                                        onClick={() => handleDeleteClick(child)}
                                    >
                                        Delete
                                    </Button>
                                </Box>
                            </CardContent>
                        </Card>
                    ))}
                    {filtered.length === 0 && (
                        <Typography color="text.secondary" textAlign="center" py={4}>
                            No children found.
                        </Typography>
                    )}
                </Box>
            ) : (
                <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell><strong>Name</strong></TableCell>
                                <TableCell><strong>Age</strong></TableCell>
                                <TableCell><strong>Parent Email</strong></TableCell>
                                <TableCell><strong>Created</strong></TableCell>
                                <TableCell align="right"><strong>Actions</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filtered.map(child => (
                                <TableRow key={child.id} hover>
                                    <TableCell>{child.name}</TableCell>
                                    <TableCell>{child.age ?? '—'}</TableCell>
                                    <TableCell>{child.parentEmail}</TableCell>
                                    <TableCell>{formatDate(child.createdAt)}</TableCell>
                                    <TableCell align="right">
                                        <Tooltip title="Delete child profile and activities">
                                            <IconButton
                                                size="small"
                                                color="error"
                                                onClick={() => handleDeleteClick(child)}
                                            >
                                                <DeleteIcon fontSize="small" />
                                            </IconButton>
                                        </Tooltip>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {filtered.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                        No children found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteConfirmOpen} onClose={() => !deleting && setDeleteConfirmOpen(false)} maxWidth="xs">
                <DialogTitle>Delete Child Profile</DialogTitle>
                <DialogContent>
                    <Typography>
                        Permanently delete <strong>{deleteTarget?.name}</strong>? All of their activities will also be deleted. This cannot be undone.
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
        </Box>
    );
};

export default ChildManagement;
