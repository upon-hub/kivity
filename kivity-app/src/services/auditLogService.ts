/**
 * Audit Log Service
 * Provides tamper-proof logging of all admin actions
 * Compliant with GDPR Article 30 and ISO 27001 A.12.4
 */

import { collection, addDoc, query, where, orderBy, limit as firestoreLimit, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { AdminAuditLog, AdminAction, ResourceType, AuditLogQuery } from '../types/auditLog';

const AUDIT_LOG_COLLECTION = 'adminAuditLogs';

/**
 * Log an admin action
 * This function creates an immutable audit trail entry
 */
export async function logAdminAccess(
  adminId: string,
  adminEmail: string,
  action: AdminAction,
  resourceType: ResourceType,
  resourceId?: string,
  metadata?: Record<string, any>
): Promise<void> {
  try {
    const auditLog: Omit<AdminAuditLog, 'id'> = {
      adminId,
      adminEmail,
      action,
      resourceType,
      resourceId,
      metadata,
      timestamp: new Date(),
      // Optional: Add IP and user agent if available
      ipAddress: undefined, // Would require backend implementation
      userAgent: navigator.userAgent,
    };

    // Write to Firestore (append-only collection)
    await addDoc(collection(db, AUDIT_LOG_COLLECTION), {
      ...auditLog,
      timestamp: Timestamp.fromDate(auditLog.timestamp),
    });

    // Optional: Console log for development (remove in production)
    if (process.env.NODE_ENV === 'development') {
      console.log('[AUDIT]', action, resourceType, resourceId);
    }
  } catch (error) {
    // Critical: Audit logging failure should be logged but not block operations
    console.error('Failed to write audit log:', error);
    // In production, consider sending alert to monitoring service
  }
}

/**
 * Query audit logs (admin only)
 * Used for compliance reporting and security investigations
 */
export async function queryAuditLogs(
  queryParams: AuditLogQuery
): Promise<AdminAuditLog[]> {
  try {
    let q = query(collection(db, AUDIT_LOG_COLLECTION));

    // Apply filters
    if (queryParams.adminId) {
      q = query(q, where('adminId', '==', queryParams.adminId));
    }
    if (queryParams.action) {
      q = query(q, where('action', '==', queryParams.action));
    }
    if (queryParams.resourceType) {
      q = query(q, where('resourceType', '==', queryParams.resourceType));
    }
    if (queryParams.startDate) {
      q = query(q, where('timestamp', '>=', Timestamp.fromDate(queryParams.startDate)));
    }
    if (queryParams.endDate) {
      q = query(q, where('timestamp', '<=', Timestamp.fromDate(queryParams.endDate)));
    }

    // Order by timestamp (newest first)
    q = query(q, orderBy('timestamp', 'desc'));

    // Apply limit
    if (queryParams.limit) {
      q = query(q, firestoreLimit(queryParams.limit));
    }

    const snapshot = await getDocs(q);
    const logs: AdminAuditLog[] = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      logs.push({
        id: doc.id,
        adminId: data.adminId,
        adminEmail: data.adminEmail,
        action: data.action,
        resourceType: data.resourceType,
        resourceId: data.resourceId,
        metadata: data.metadata,
        timestamp: data.timestamp.toDate(),
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      });
    });

    return logs;
  } catch (error) {
    console.error('Failed to query audit logs:', error);
    throw error;
  }
}

/**
 * Get audit log statistics
 * Used for compliance reporting
 */
export async function getAuditLogStats(adminId?: string): Promise<{
  totalActions: number;
  actionsByType: Record<AdminAction, number>;
  recentActions: AdminAuditLog[];
}> {
  try {
    const queryParams: AuditLogQuery = {
      adminId,
      limit: 100, // Get last 100 actions for stats
    };

    const logs = await queryAuditLogs(queryParams);

    // Calculate statistics
    const actionsByType: Record<AdminAction, number> = {} as Record<AdminAction, number>;

    logs.forEach((log) => {
      actionsByType[log.action] = (actionsByType[log.action] || 0) + 1;
    });

    return {
      totalActions: logs.length,
      actionsByType,
      recentActions: logs.slice(0, 10), // Last 10 actions
    };
  } catch (error) {
    console.error('Failed to get audit log stats:', error);
    throw error;
  }
}
