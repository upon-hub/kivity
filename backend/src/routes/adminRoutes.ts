import express from 'express';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
import {
    getAllUsers,
    updateUserRole,
    getSystemSettings,
    updateSystemSetting,
    getPerformanceMetrics,
    triggerBackup,
    listBackups
} from '../controllers/adminController';

const router = express.Router();

// All routes here require Authentication AND Admin Role
router.use(authenticate, requireAdmin);

// User Management
router.get('/users', getAllUsers);
router.put('/users/:id/role', updateUserRole);

// System Settings
router.get('/settings', getSystemSettings);
router.post('/settings', updateSystemSetting);

// Performance Metrics
router.get('/performance', getPerformanceMetrics);

// Database Maintenance
router.post('/backup', triggerBackup);
router.get('/backups', listBackups);

export default router;
