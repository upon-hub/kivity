"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listBackups = exports.triggerBackup = exports.updateSystemSetting = exports.getSystemSettings = exports.updateUserRole = exports.getAllUsers = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const child_process_1 = require("child_process");
const util_1 = __importDefault(require("util"));
const execPromise = util_1.default.promisify(child_process_1.exec);
// --- User Management ---
const getAllUsers = async (req, res) => {
    try {
        const users = await prisma_1.default.user.findMany({
            select: {
                id: true,
                email: true,
                displayName: true,
                role: true,
                isPremium: true,
                createdAt: true,
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(users);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
};
exports.getAllUsers = getAllUsers;
const updateUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body; // 'USER' | 'ADMIN'
        const updatedUser = await prisma_1.default.user.update({
            where: { id: id },
            data: { role },
        });
        res.json(updatedUser);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to update user role' });
    }
};
exports.updateUserRole = updateUserRole;
// --- System Settings ---
const getSystemSettings = async (req, res) => {
    try {
        const settings = await prisma_1.default.systemSetting.findMany();
        // Convert array to object for easier frontend consumption
        const settingsMap = settings.reduce((acc, curr) => {
            acc[curr.key] = curr.value;
            return acc;
        }, {});
        res.json(settingsMap);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
};
exports.getSystemSettings = getSystemSettings;
const updateSystemSetting = async (req, res) => {
    try {
        const { key, value, description } = req.body;
        const setting = await prisma_1.default.systemSetting.upsert({
            where: { key },
            update: { value, description },
            create: { key, value, description },
        });
        res.json(setting);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to update setting' });
    }
};
exports.updateSystemSetting = updateSystemSetting;
// --- Database Maintenance ---
const triggerBackup = async (req, res) => {
    try {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const fileName = `backup-${timestamp}.sql`;
        const backupPath = path_1.default.join(__dirname, '../../backups', fileName);
        // Ensure backups dir exists
        if (!fs_1.default.existsSync(path_1.default.join(__dirname, '../../backups'))) {
            fs_1.default.mkdirSync(path_1.default.join(__dirname, '../../backups'));
        }
        // This command assumes pg_dump is available in the environment (e.g. valid DB path)
        // In Docker, this might run against `db` host.
        const dbUrl = process.env.DATABASE_URL;
        if (!dbUrl)
            throw new Error('DATABASE_URL not set');
        // Simple pg_dump (Caution: requires pg_dump installed on the Node container)
        // For now, we simulate success or try basic command if env allows.
        // In a real prod environment, one would call a separate backup service or use a node pg client to dump.
        await execPromise(`pg_dump "${dbUrl}" > "${backupPath}"`);
        const stats = fs_1.default.statSync(backupPath);
        const log = await prisma_1.default.backupLog.create({
            data: {
                fileName,
                sizeBytes: stats.size,
                status: 'success',
                createdBy: req.user?.userId,
            }
        });
        res.json({ message: 'Backup created successfully', log });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Backup failed' });
    }
};
exports.triggerBackup = triggerBackup;
const listBackups = async (req, res) => {
    try {
        const backups = await prisma_1.default.backupLog.findMany({
            orderBy: { createdAt: 'desc' }
        });
        res.json(backups);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to list backups' });
    }
};
exports.listBackups = listBackups;
//# sourceMappingURL=adminController.js.map