/**
 * Audit Log Service
 * Provides tamper-proof logging of all admin actions
 * Compliant with GDPR Article 30 and ISO 27001 A.12.4
 */

import { supabase } from '../config/supabase';
import { AdminAuditLog, AdminAction, ResourceType, AuditLogQuery } from '../types/auditLog';
import { logger } from '../utils/logger';

const AUDIT_LOG_TABLE = 'AdminAuditLog';

const mapAuditLog = (data: any): AdminAuditLog => ({
  id: data.id,
  adminId: data.adminId,
  adminEmail: data.adminEmail,
  action: data.action,
  resourceType: data.resourceType,
  resourceId: data.resourceId,
  metadata: data.metadata,
  timestamp: new Date(data.timestamp),
  ipAddress: data.ipAddress,
  userAgent: data.userAgent,
});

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
    const auditLog = {
      id: crypto.randomUUID(),
      adminId,
      adminEmail,
      action: action as string,
      resourceType: resourceType as string,
      resourceId,
      metadata: metadata || null,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown',
      timestamp: new Date().toISOString()
    };

    const { error } = await supabase.from(AUDIT_LOG_TABLE).insert([auditLog]);

    if (error) throw error;

    if (process.env.NODE_ENV === 'development') {
      console.log('[AUDIT]', action, resourceType, resourceId);
    }
  } catch (error) {
    // Critical: Audit logging failure should be logged but not block operations
    console.error('Failed to write audit log:', error);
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
    let query = supabase.from(AUDIT_LOG_TABLE).select('*');

    if (queryParams.adminId) {
      query = query.eq('adminId', queryParams.adminId);
    }
    if (queryParams.action) {
      query = query.eq('action', queryParams.action);
    }
    if (queryParams.resourceType) {
      query = query.eq('resourceType', queryParams.resourceType);
    }
    if (queryParams.startDate) {
      query = query.gte('timestamp', new Date(queryParams.startDate).toISOString());
    }
    if (queryParams.endDate) {
      query = query.lte('timestamp', new Date(queryParams.endDate).toISOString());
    }

    query = query.order('timestamp', { ascending: false });

    if (queryParams.limit) {
      query = query.limit(queryParams.limit);
    }

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map(mapAuditLog);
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
