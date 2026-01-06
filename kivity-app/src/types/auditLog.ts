/**
 * Audit Log Types
 * Tracks all admin actions for compliance and security monitoring
 */

export interface AdminAuditLog {
  id?: string;
  adminId: string;
  adminEmail: string;
  action: AdminAction;
  resourceType: ResourceType;
  resourceId?: string;
  metadata?: Record<string, any>;
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
}

export enum AdminAction {
  VIEW_DASHBOARD = 'view_dashboard',
  VIEW_USERS = 'view_users',
  VIEW_CHILDREN_METADATA = 'view_children_metadata',
  VIEW_ACTIVITIES_METADATA = 'view_activities_metadata',
  MANAGE_USER = 'manage_user',
  DELETE_ORPHANED_DATA = 'delete_orphaned_data',
  EXPORT_STATISTICS = 'export_statistics',
  VIEW_SYSTEM_HEALTH = 'view_system_health',
}

export enum ResourceType {
  USER = 'user',
  CHILD_PROFILE = 'child_profile',
  ACTIVITY = 'activity',
  SYSTEM = 'system',
  STATISTICS = 'statistics',
}

export interface AuditLogQuery {
  adminId?: string;
  action?: AdminAction;
  resourceType?: ResourceType;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
}
