import React, { useState } from 'react';
import {
    Box,
    Paper,
    Typography,
    Grid,
    Card,
    CardContent,
    IconButton,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    TextField,
    DialogActions,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Chip,
    useTheme,
    alpha,
} from '@mui/material';
import {
    Add as AddIcon,
    Restaurant as RestaurantIcon,
    BreakfastDining as BreakfastIcon,
    LunchDining as LunchIcon,
    DinnerDining as DinnerIcon,
    MoreVert as MoreVertIcon,
} from '@mui/icons-material';

interface Meal {
    id: string;
    day: string;
    type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
    name: string;
    notes?: string;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEAL_TYPES = [
    { value: 'breakfast', label: 'Breakfast', icon: <BreakfastIcon fontSize="small" /> },
    { value: 'lunch', label: 'Lunch', icon: <LunchIcon fontSize="small" /> },
    { value: 'dinner', label: 'Dinner', icon: <DinnerIcon fontSize="small" /> },
];

const MealPlanner: React.FC = () => {
    const theme = useTheme();
    const [meals, setMeals] = useState<Meal[]>([]);
    const [openDialog, setOpenDialog] = useState(false);
    const [currentMeal, setCurrentMeal] = useState<Partial<Meal>>({
        day: 'Monday',
        type: 'dinner',
        name: '',
    });

    const handleOpenDialog = (day?: string, type?: any) => {
        setCurrentMeal({
            day: day || 'Monday',
            type: type || 'dinner',
            name: '',
        });
        setOpenDialog(true);
    };

    const handleSave = () => {
        if (currentMeal.name) {
            const newMeal: Meal = {
                id: Date.now().toString(),
                day: currentMeal.day!,
                type: currentMeal.type!,
                name: currentMeal.name,
                notes: currentMeal.notes,
            };
            setMeals([...meals, newMeal]);
            setOpenDialog(false);
        }
    };

    const getMealsForDay = (day: string) => meals.filter(m => m.day === day);

    return (
        <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h5" fontWeight={700}>Weekly Plan</Typography>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => handleOpenDialog()}
                >
                    Add Meal
                </Button>
            </Box>

            <Grid container spacing={2}>
                {DAYS.map((day) => (
                    <Grid item xs={12} key={day}>
                        <Paper
                            sx={{
                                p: 2,
                                borderRadius: 3,
                                border: `1px solid ${theme.palette.divider}`,
                                bgcolor: alpha(theme.palette.background.paper, 0.5)
                            }}
                        >
                            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2, color: theme.palette.primary.main }}>
                                {day}
                            </Typography>

                            <Grid container spacing={2}>
                                {MEAL_TYPES.map((type) => {
                                    const dayMeals = getMealsForDay(day).filter(m => m.type === type.value);

                                    return (
                                        <Grid item xs={12} md={4} key={type.value}>
                                            <Box
                                                sx={{
                                                    p: 1.5,
                                                    borderRadius: 2,
                                                    bgcolor: alpha(theme.palette.action.hover, 0.5),
                                                    minHeight: 80,
                                                    border: '1px dashed',
                                                    borderColor: theme.palette.divider,
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s',
                                                    '&:hover': {
                                                        borderColor: theme.palette.primary.main,
                                                        bgcolor: alpha(theme.palette.primary.main, 0.05)
                                                    }
                                                }}
                                                onClick={() => handleOpenDialog(day, type.value)}
                                            >
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, opacity: 0.7 }}>
                                                    {type.icon}
                                                    <Typography variant="caption" fontWeight={600} textTransform="uppercase">
                                                        {type.label}
                                                    </Typography>
                                                </Box>

                                                {dayMeals.length > 0 ? (
                                                    dayMeals.map(meal => (
                                                        <Paper
                                                            key={meal.id}
                                                            elevation={0}
                                                            sx={{
                                                                p: 1,
                                                                mb: 0.5,
                                                                bgcolor: theme.palette.background.paper,
                                                                borderRadius: 1,
                                                                border: `1px solid ${theme.palette.divider}`,
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'space-between'
                                                            }}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                // Edit could go here
                                                            }}
                                                        >
                                                            <Typography variant="body2">{meal.name}</Typography>
                                                        </Paper>
                                                    ))
                                                ) : (
                                                    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 40, opacity: 0.3 }}>
                                                        <AddIcon fontSize="small" />
                                                    </Box>
                                                )}
                                            </Box>
                                        </Grid>
                                    );
                                })}
                            </Grid>
                        </Paper>
                    </Grid>
                ))}
            </Grid>

            <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Add Meal</DialogTitle>
                <DialogContent>
                    <FormControl fullWidth margin="normal">
                        <InputLabel>Day</InputLabel>
                        <Select
                            value={currentMeal.day}
                            label="Day"
                            onChange={(e) => setCurrentMeal({ ...currentMeal, day: e.target.value })}
                        >
                            {DAYS.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                        </Select>
                    </FormControl>
                    <FormControl fullWidth margin="normal">
                        <InputLabel>Type</InputLabel>
                        <Select
                            value={currentMeal.type}
                            label="Type"
                            onChange={(e) => setCurrentMeal({ ...currentMeal, type: e.target.value as any })}
                        >
                            {MEAL_TYPES.map(t => <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>)}
                        </Select>
                    </FormControl>
                    <TextField
                        fullWidth
                        margin="normal"
                        label="Meal Name"
                        placeholder="e.g. Spaghetti Bolognese"
                        value={currentMeal.name}
                        onChange={(e) => setCurrentMeal({ ...currentMeal, name: e.target.value })}
                        autoFocus
                    />
                    <TextField
                        fullWidth
                        margin="normal"
                        label="Notes/Ingredients"
                        multiline
                        rows={2}
                        value={currentMeal.notes}
                        onChange={(e) => setCurrentMeal({ ...currentMeal, notes: e.target.value })}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
                    <Button onClick={handleSave} variant="contained" disabled={!currentMeal.name}>Save</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default MealPlanner;
