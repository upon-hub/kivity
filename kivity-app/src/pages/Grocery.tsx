import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Paper,
  Grid,
  Card,
  CardContent,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Snackbar,
  Alert,
  useTheme,
  useMediaQuery,
  CircularProgress,
  Checkbox,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction,
  Divider,
  Tooltip,
  alpha,
  Tabs,
  Tab
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ShoppingCart as ShoppingCartIcon,
  CheckCircle as CheckCircleIcon,
  RadioButtonUnchecked as UncheckedIcon,
  AddShoppingCart as AddShoppingCartIcon,
  RestaurantMenu as RestaurantMenuIcon,
  Lock as LockIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  createGroceryList,
  getGroceryLists,
  updateGroceryList,
  deleteGroceryList,
  addGroceryItem,
  updateGroceryItem,
  deleteGroceryItem,
  markItemPurchased,
  markItemUnpurchased,
  subscribeToGroceryLists
} from '../services/groceryService';
import { GroceryList, GroceryItem, CreateGroceryListData, CreateGroceryItemData } from '../types/grocery';
import MealPlanner from '../components/Meals/MealPlanner'; // Import MealPlanner
import { hasFamilyPlusAccess } from '../utils/tierUtils';

// Note: Categories will be translated in the component using t() function
const GROCERY_CATEGORIES = [
  { value: 'produce', labelKey: 'grocery.categoryProduce' },
  { value: 'dairy', labelKey: 'grocery.categoryDairy' },
  { value: 'meat', labelKey: 'grocery.categoryMeat' },
  { value: 'bakery', labelKey: 'grocery.categoryBakery' },
  { value: 'frozen', labelKey: 'grocery.categoryFrozen' },
  { value: 'pantry', labelKey: 'grocery.categoryPantry' },
  { value: 'beverages', labelKey: 'grocery.categoryBeverages' },
  { value: 'other', labelKey: 'grocery.categoryOther' }
];

const Grocery: React.FC = () => {
  const { user, userProfile } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDarkMode = theme.palette.mode === 'dark';

  // Tab State
  const [tabValue, setTabValue] = useState(0);

  const [lists, setLists] = useState<GroceryList[]>([]);
  const [loading, setLoading] = useState(true);
  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [selectedList, setSelectedList] = useState<GroceryList | null>(null);
  const [currentList, setCurrentList] = useState<Partial<GroceryList>>({
    name: '',
    description: ''
  });
  const [currentItem, setCurrentItem] = useState<Partial<GroceryItem>>({
    name: '',
    quantity: '',
    category: 'other'
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        const listsData = await getGroceryLists(user.uid);
        setLists(listsData);
      } catch (error) {
        console.error('Error loading data:', error);
        setSnackbar({ open: true, message: t('grocery.failedToLoad'), severity: 'error' });
      } finally {
        setLoading(false);
      }
    };

    loadData();

    // Subscribe to real-time updates
    const unsubscribe = subscribeToGroceryLists(user.uid, (updatedLists) => {
      setLists(updatedLists);
    });

    return () => unsubscribe();
  }, [user]);

  const handleOpenListDialog = (list?: GroceryList) => {
    if (list) {
      setCurrentList(list);
    } else {
      setCurrentList({ name: '', description: '' });
    }
    setListDialogOpen(true);
  };

  const handleCloseListDialog = () => {
    setListDialogOpen(false);
    setCurrentList({ name: '', description: '' });
  };

  const handleSaveList = async () => {
    if (!user || !currentList.name) {
      setSnackbar({ open: true, message: t('grocery.listName') + ' ' + t('common.required'), severity: 'error' });
      return;
    }

    try {
      setLoading(true);
      const listData: CreateGroceryListData = {
        name: currentList.name,
        description: currentList.description || '',
        sharedWith: currentList.sharedWith || [],
        isActive: true
      };

      if (currentList.id) {
        await updateGroceryList(currentList.id, listData);
        setSnackbar({ open: true, message: t('grocery.listUpdated'), severity: 'success' });
      } else {
        await createGroceryList(listData, user.uid);
        setSnackbar({ open: true, message: t('grocery.listCreated'), severity: 'success' });
      }

      // Explicit refresh — don't rely solely on real-time subscription
      const refreshed = await getGroceryLists(user.uid);
      setLists(refreshed);

      handleCloseListDialog();
    } catch (error) {
      console.error('Error saving list:', error);
      const msg = error instanceof Error ? error.message : (error as { message?: string })?.message || t('grocery.failedToSave');
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteList = async (listId: string) => {
    if (!window.confirm(t('grocery.confirmDeleteList'))) return;

    try {
      setLoading(true);
      await deleteGroceryList(listId);
      setSnackbar({ open: true, message: t('grocery.listDeleted'), severity: 'success' });
    } catch (error) {
      console.error('Error deleting list:', error);
      setSnackbar({ open: true, message: t('grocery.failedToDelete'), severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenItemDialog = (list: GroceryList, item?: GroceryItem) => {
    setSelectedList(list);
    if (item) {
      setCurrentItem(item);
    } else {
      setCurrentItem({ name: '', quantity: '', category: 'other' });
    }
    setItemDialogOpen(true);
  };

  const handleCloseItemDialog = () => {
    setItemDialogOpen(false);
    setSelectedList(null);
    setCurrentItem({ name: '', quantity: '', category: 'other' });
  };

  const handleSaveItem = async () => {
    if (!user || !selectedList || !currentItem.name) {
      setSnackbar({ open: true, message: t('grocery.itemName') + ' ' + t('common.required'), severity: 'error' });
      return;
    }

    try {
      setLoading(true);
      const itemData: CreateGroceryItemData = {
        name: currentItem.name,
        quantity: currentItem.quantity || '',
        category: currentItem.category || 'other',
        notes: currentItem.notes || ''
      };

      if (currentItem.id) {
        await updateGroceryItem(currentItem.id, { ...itemData, listId: selectedList.id || '' });
        setSnackbar({ open: true, message: t('grocery.itemUpdated'), severity: 'success' });
      } else {
        await addGroceryItem(selectedList.id || '', itemData, user.uid);
        setSnackbar({ open: true, message: t('grocery.itemAdded'), severity: 'success' });
      }

      handleCloseItemDialog();
    } catch (error) {
      console.error('Error saving item:', error);
      setSnackbar({ open: true, message: t('grocery.failedToSave'), severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleItemPurchased = async (item: GroceryItem, listId: string) => {
    if (!user) return;

    try {
      if (item.isPurchased) {
        await markItemUnpurchased(item.id || '', listId);
      } else {
        await markItemPurchased(item.id || '', listId, user.uid);
      }
    } catch (error) {
      console.error('Error toggling item:', error);
      setSnackbar({ open: true, message: t('grocery.failedToUpdateItem'), severity: 'error' });
    }
  };

  const handleDeleteItem = async (itemId: string, listId: string) => {
    try {
      await deleteGroceryItem(itemId, listId);
      setSnackbar({ open: true, message: t('grocery.itemDeleted'), severity: 'success' });
    } catch (error) {
      console.error('Error deleting item:', error);
      setSnackbar({ open: true, message: t('grocery.failedToDeleteItem'), severity: 'error' });
    }
  };

  const getItemsByCategory = (items: GroceryItem[]) => {
    const grouped: Record<string, GroceryItem[]> = {};
    items.forEach(item => {
      if (!grouped[item.category]) {
        grouped[item.category] = [];
      }
      grouped[item.category].push(item);
    });
    return grouped;
  };

  if (!hasFamilyPlusAccess(userProfile?.tier, userProfile?.isPremium)) {
    return (
      <Container maxWidth="lg" sx={{ py: 6, textAlign: 'center' }}>
        <LockIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
        <Typography variant="h5" gutterBottom>Family+ Feature</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Grocery is available on the Family+ plan. Upgrade to get Grocery, Chores, Messages and all Family features.
        </Typography>
        <Button variant="contained" size="large" onClick={() => navigate('/premium-upgrade')}>
          View Plans
        </Button>
      </Container>
    );
  }

  if (loading && lists.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 0, maxWidth: '1200px', mx: 'auto', minHeight: '100vh', color: isDarkMode ? '#EAEAEA' : '#333333' }}>

      {/* Header and Tabs */}
      <Box sx={{ mb: 3 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            fontFamily: '"Inter", "SF Pro Display", "Poppins", sans-serif',
            background: isDarkMode
              ? 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 50%, #ffffff 100%)'
              : 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '-0.02em',
            mb: 2,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {tabValue === 0
            ? <><ShoppingCartIcon sx={{ mr: 0.75, fontSize: '1.1em', WebkitTextFillColor: isDarkMode ? '#e0e0e0' : '#06B6D4' }} />{t('grocery.title')}</>
            : <><RestaurantMenuIcon sx={{ mr: 0.75, fontSize: '1.1em', WebkitTextFillColor: isDarkMode ? '#e0e0e0' : '#06B6D4' }} />{t('grocery.mealPlan')}</>
          }
        </Typography>

        <Paper elevation={0} sx={{ borderRadius: 2, overflow: 'hidden', border: `1px solid ${theme.palette.divider}` }}>
          <Tabs
            value={tabValue}
            onChange={(_, v) => setTabValue(v)}
            variant="fullWidth"
            indicatorColor="primary"
            textColor="primary"
            sx={{ bgcolor: theme.palette.background.paper }}
          >
            <Tab icon={<ShoppingCartIcon />} label={t('grocery.title')} iconPosition="start" />
            <Tab icon={<RestaurantMenuIcon />} label={t('grocery.mealPlan')} iconPosition="start" />
          </Tabs>
        </Paper>
      </Box>


      {tabValue === 0 && (
        <>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 3 }}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenListDialog()}
              sx={{ borderRadius: 2 }}
            >
              {t('grocery.newList')}
            </Button>
          </Box>

          <Grid container spacing={3}>
            {lists.map((list) => {
              const itemsByCategory = getItemsByCategory(list.items || []);
              const purchasedCount = (list.items || []).filter(i => i.isPurchased).length;
              const totalCount = (list.items || []).length;

              return (
                <Grid item xs={12} md={6} key={list.id}>
                  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <CardContent sx={{ flexGrow: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                            {list.name}
                          </Typography>
                          {list.description && (
                            <Typography variant="body2" color="text.secondary">
                              {list.description}
                            </Typography>
                          )}
                          <Chip
                            label={`${purchasedCount}/${totalCount} ${t('grocery.items')}`}
                            size="small"
                            sx={{ mt: 1 }}
                          />
                        </Box>
                        <Box>
                          <Tooltip title={t('grocery.editList')}>
                            <IconButton size="small" onClick={() => handleOpenListDialog(list)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={t('grocery.deleteList')}>
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteList(list.id || '')}
                              sx={{ color: 'error.main' }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </Box>

                      <Divider sx={{ my: 2 }} />

                      {list.items && list.items.length > 0 ? (
                        <Box>
                          {Object.entries(itemsByCategory).map(([category, items]) => (
                            <Box key={category} sx={{ mb: 2 }}>
                              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1, textTransform: 'capitalize' }}>
                                {GROCERY_CATEGORIES.find(c => c.value === category)?.labelKey ? t(GROCERY_CATEGORIES.find(c => c.value === category)!.labelKey) : category}
                              </Typography>
                              <List dense>
                                {items.map((item) => (
                                  <ListItem
                                    key={item.id}
                                    sx={{
                                      bgcolor: item.isPurchased ? alpha('#10B981', 0.05) : 'transparent',
                                      borderRadius: 1,
                                      mb: 0.5
                                    }}
                                  >
                                    <ListItemIcon>
                                      <Checkbox
                                        checked={item.isPurchased}
                                        onChange={() => handleToggleItemPurchased(item, list.id || '')}
                                        icon={<UncheckedIcon />}
                                        checkedIcon={<CheckCircleIcon sx={{ color: '#10B981' }} />}
                                      />
                                    </ListItemIcon>
                                    <ListItemText
                                      primary={
                                        <Typography
                                          sx={{
                                            textDecoration: item.isPurchased ? 'line-through' : 'none',
                                            opacity: item.isPurchased ? 0.6 : 1
                                          }}
                                        >
                                          {item.name}
                                          {item.quantity && ` (${item.quantity})`}
                                        </Typography>
                                      }
                                      secondary={item.notes}
                                    />
                                    <ListItemSecondaryAction>
                                      <IconButton
                                        edge="end"
                                        size="small"
                                        onClick={() => handleOpenItemDialog(list, item)}
                                      >
                                        <EditIcon fontSize="small" />
                                      </IconButton>
                                      <IconButton
                                        edge="end"
                                        size="small"
                                        onClick={() => handleDeleteItem(item.id || '', list.id || '')}
                                        sx={{ color: 'error.main' }}
                                      >
                                        <DeleteIcon fontSize="small" />
                                      </IconButton>
                                    </ListItemSecondaryAction>
                                  </ListItem>
                                ))}
                              </List>
                            </Box>
                          ))}
                        </Box>
                      ) : (
                        <Box sx={{ textAlign: 'center', py: 4 }}>
                          <AddShoppingCartIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            {t('grocery.noItems')}
                          </Typography>
                        </Box>
                      )}
                    </CardContent>
                    <Box sx={{ p: 2, pt: 0 }}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={() => handleOpenItemDialog(list)}
                      >
                        {t('grocery.addItem')}
                      </Button>
                    </Box>
                  </Card>
                </Grid>
              );
            })}
          </Grid>

          {lists.length === 0 && (
            <Paper sx={{ p: 4, textAlign: 'center', mt: 4 }}>
              <ShoppingCartIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">
                {t('grocery.noLists')}
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => handleOpenListDialog()}
                sx={{ mt: 2 }}
              >
                {t('grocery.createFirstList')}
              </Button>
            </Paper>
          )}
        </>
      )}

      {tabValue === 1 && (
        <MealPlanner />
      )}

      {/* List Dialog */}
      <Dialog open={listDialogOpen} onClose={handleCloseListDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{currentList.id ? t('grocery.editList') : t('grocery.newList')}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label={t('grocery.listName')}
            value={currentList.name}
            onChange={(e) => setCurrentList({ ...currentList, name: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label={t('grocery.description')}
            value={currentList.description || ''}
            onChange={(e) => setCurrentList({ ...currentList, description: e.target.value })}
            margin="normal"
            multiline
            rows={2}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseListDialog}>{t('children.cancel')}</Button>
          <Button onClick={handleSaveList} variant="contained" disabled={loading}>
            {currentList.id ? t('common.update') : t('common.create')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Item Dialog */}
      <Dialog open={itemDialogOpen} onClose={handleCloseItemDialog} maxWidth="sm" fullWidth>
        <DialogTitle>{currentItem.id ? t('grocery.editItem') : t('grocery.addItem')}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label={t('grocery.itemName')}
            value={currentItem.name}
            onChange={(e) => setCurrentItem({ ...currentItem, name: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label={t('grocery.quantity')}
            value={currentItem.quantity || ''}
            onChange={(e) => setCurrentItem({ ...currentItem, quantity: e.target.value })}
            margin="normal"
            placeholder={t('grocery.quantityPlaceholder')}
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>{t('grocery.category')}</InputLabel>
            <Select
              value={currentItem.category || 'other'}
              onChange={(e) => setCurrentItem({ ...currentItem, category: e.target.value as any })}
            >
              {GROCERY_CATEGORIES.map(cat => (
                <MenuItem key={cat.value} value={cat.value}>
                  {t(cat.labelKey)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label={t('grocery.notes')}
            value={currentItem.notes || ''}
            onChange={(e) => setCurrentItem({ ...currentItem, notes: e.target.value })}
            margin="normal"
            multiline
            rows={2}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseItemDialog}>{t('children.cancel')}</Button>
          <Button onClick={handleSaveItem} variant="contained" disabled={loading}>
            {currentItem.id ? t('common.update') : t('grocery.addItem')}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity}>{snackbar.message}</Alert>
      </Snackbar>
    </Box>
  );
};

export default Grocery;
