import { useState, useEffect } from 'react';
import { ExtendedUser } from '../contexts/AuthContext';
import { getPendingReminders, getUnresolvedConflicts, SmartReminder, ConflictDetection } from '../services/notificationService';

interface DashboardAlerts {
    pendingReminders: SmartReminder[];
    conflicts: ConflictDetection[];
    dismissedConflicts: string[];
    pendingInvites: any[];
    showCoparentCTA: boolean;
    notificationPermission: NotificationPermission;
    handleDismissConflict: (conflictId: string) => void;
    handleRequestPush: () => Promise<void>;
    dismissCoparentCTA: () => void;
}

export const useDashboardAlerts = (user: ExtendedUser | null): DashboardAlerts => {
    const [alerts, setAlerts] = useState({
        pendingReminders: [] as SmartReminder[],
        conflicts: [] as ConflictDetection[],
        dismissedConflicts: [] as string[],
        pendingInvites: [] as any[],
        showCoparentCTA: true,
        notificationPermission: (() => {
            if (typeof window === 'undefined' || !window.Notification) return 'default' as NotificationPermission;
            const perm = window.Notification.permission;
            if (perm !== 'default') return perm;
            if (localStorage.getItem('kivity_notif_prompted')) return 'denied' as NotificationPermission;
            return 'default' as NotificationPermission;
        })()
    });

    // Check if co-parent CTA was dismissed
    useEffect(() => {
        if (user) {
            const dismissed = localStorage.getItem('coparent_cta_dismissed');
            if (dismissed) {
                setAlerts(prev => ({ ...prev, showCoparentCTA: false }));
            }
        }
    }, [user]);

    // Load notifications, conflicts, and invites
    useEffect(() => {
        const loadAlerts = async () => {
            if (!user) return;

            try {
                const [pendingReminders, conflicts] = await Promise.all([
                    getPendingReminders(user.uid),
                    getUnresolvedConflicts(user.uid)
                ]);

                let pendingInvites: any[] = [];
                if (user.email) {
                    try {
                        const { getReceivedInvitations } = await import('../services/coParentService');
                        const invites = await getReceivedInvitations(user.email);
                        pendingInvites = invites.filter(inv => inv.status === 'pending');
                    } catch (e) {
                        console.error('Failed to load pending invites for dashboard', e);
                    }
                }

                setAlerts(prev => ({
                    ...prev,
                    pendingReminders,
                    pendingInvites,
                    conflicts: conflicts.filter(c => !c.id || !prev.dismissedConflicts.includes(c.id))
                }));
            } catch (error) {
                console.error('Error loading detailed alerts:', error);
            }
        };

        loadAlerts();
    }, [user]);

    const handleDismissConflict = (conflictId: string) => {
        setAlerts(prev => ({
            ...prev,
            dismissedConflicts: [...prev.dismissedConflicts, conflictId],
            conflicts: prev.conflicts.filter(c => c.id !== conflictId)
        }));
    };

    const dismissCoparentCTA = () => {
        localStorage.setItem('coparent_cta_dismissed', 'true');
        setAlerts(prev => ({ ...prev, showCoparentCTA: false }));
    };

    const handleRequestPush = async () => {
        try {
            const { requestNotificationPermission } = await import('../services/notificationService');
            localStorage.setItem('kivity_notif_prompted', '1');
            const granted = await requestNotificationPermission();
            if (granted) {
                try {
                    new window.Notification('Kivity', {
                        body: "Notifications enabled. You'll receive reminders for upcoming activities.",
                        icon: '/logo192.png',
                        tag: 'kivity-enabled',
                    });
                } catch (_) { /* ignore */ }
            }
            setAlerts(prev => ({
                ...prev,
                notificationPermission: granted ? 'granted' : 'denied'
            }));
        } catch (e) {
            console.error('Push request error', e);
        }
    };

    return {
        ...alerts,
        handleDismissConflict,
        handleRequestPush,
        dismissCoparentCTA
    };
};
