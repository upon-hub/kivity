import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import prisma from '../prisma';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import util from 'util';
import { requestCount } from '../app';

const execPromise = util.promisify(exec);

// --- User Management ---
export const getAllUsers = async (req: AuthRequest, res: Response) => {
    try {
        const users = await prisma.user.findMany({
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
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
};

export const updateUserRole = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { role } = req.body; // 'USER' | 'ADMIN'

        const updatedUser = await prisma.user.update({
            where: { id: id as string },
            data: { role },
        });
        res.json(updatedUser);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update user role' });
    }
};

// --- System Settings ---
export const getSystemSettings = async (req: AuthRequest, res: Response) => {
    try {
        const settings = await prisma.systemSetting.findMany();
        // Convert array to object for easier frontend consumption
        const settingsMap = settings.reduce((acc, curr) => {
            acc[curr.key] = curr.value;
            return acc;
        }, {} as Record<string, string>);
        res.json(settingsMap);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
};

export const updateSystemSetting = async (req: AuthRequest, res: Response) => {
    try {
        const { key, value, description } = req.body;
        const setting = await prisma.systemSetting.upsert({
            where: { key },
            update: { value, description },
            create: { key, value, description },
        });
        res.json(setting);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update setting' });
    }
};

// --- Performance Metrics ---
export const getPerformanceMetrics = async (_req: AuthRequest, res: Response) => {
    try {
        const mem = process.memoryUsage();
        res.json({
            uptime: process.uptime(),
            memory: {
                heapUsed:  Math.round(mem.heapUsed  / 1024 / 1024),
                heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
                rss:       Math.round(mem.rss       / 1024 / 1024),
            },
            requestCount,
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch performance metrics' });
    }
};

// --- Database Maintenance ---
export const triggerBackup = async (req: AuthRequest, res: Response) => {
    try {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const fileName = `backup-${timestamp}.sql`;
        const backupPath = path.join(__dirname, '../../backups', fileName);

        // Ensure backups dir exists
        if (!fs.existsSync(path.join(__dirname, '../../backups'))) {
            fs.mkdirSync(path.join(__dirname, '../../backups'));
        }

        const dbUrl = process.env.DATABASE_URL;
        if (!dbUrl) throw new Error('DATABASE_URL not set');

        await execPromise(`pg_dump "${dbUrl}" > "${backupPath}"`);

        const stats = fs.statSync(backupPath);

        const log = await prisma.backupLog.create({
            data: {
                fileName,
                sizeBytes: stats.size,
                status: 'success',
                createdBy: req.user?.userId,
            }
        });

        res.json({ message: 'Backup created successfully', log });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Backup failed' });
    }
};

export const listBackups = async (req: AuthRequest, res: Response) => {
    try {
        const backups = await prisma.backupLog.findMany({
            orderBy: { createdAt: 'desc' }
        });
        res.json(backups);
    } catch (error) {
        res.status(500).json({ error: 'Failed to list backups' });
    }
}
