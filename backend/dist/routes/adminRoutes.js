"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const authMiddleware_1 = require("../middleware/authMiddleware");
const adminController_1 = require("../controllers/adminController");
const router = express_1.default.Router();
// All routes here require Authentication AND Admin Role
router.use(authMiddleware_1.authenticate, authMiddleware_1.requireAdmin);
// User Management
router.get('/users', adminController_1.getAllUsers);
router.put('/users/:id/role', adminController_1.updateUserRole);
// System Settings
router.get('/settings', adminController_1.getSystemSettings);
router.post('/settings', adminController_1.updateSystemSetting);
// Database Maintenance
router.post('/backup', adminController_1.triggerBackup);
router.get('/backups', adminController_1.listBackups);
exports.default = router;
//# sourceMappingURL=adminRoutes.js.map