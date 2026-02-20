import express from 'express';
import { authenticate, requireAdmin } from '../middleware/authMiddleware';
import {
    getAllUsers,
    updateUserRole,
    getSystemSettings,
    updateSystemSetting,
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

// Database Maintenance
router.post('/backup', triggerBackup);
router.get('/backups', listBackups);

export default router;
