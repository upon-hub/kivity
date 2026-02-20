# System Administration Guide

## Overview
Kivity V2 includes a robust self-hosted Admin Backend and Portal for managing the system. This guide covers the administrative capabilities available to users with the `ADMIN` role.

## Admin Portal
Access the portal at `/admin`.
*Default Admin*: You must manually set a user's role to `ADMIN` in the database to gain initial access.

### 1. User Management
**Path**: `/admin/users`
- **List Users**: View all registered users, their premium status, and join date.
- **Role Management**: Promote users to `ADMIN` or demote to `USER`.
- **Edit/Delete**: modify user accounts (Planned).

### 2. System Settings
**Path**: `/admin/settings`
Manage critical system configurations without redeploying.
- **SMTP Configuration**:
  - `smtp_host`: Mail server host.
  - `smtp_port`: Mail server port.
  - `smtp_user` / `smtp_pass`: Credentials.
- **Payment Gateways**:
  - `paypal_client_id`: For PayPal integration.
  - `stripe_public_key`: For Stripe integration.

### 3. Database Maintenance
**Path**: `/admin/database`
- **Backup**: Trigger an immediate `pg_dump` of the PostgreSQL database.
  - Backups are stored in `backend/backups/`.
  - The filename includes a timestamp.
- **Restore**: Currently manual restoration via CLI is recommended, but the UI provides status logs.

## Technical Details
- **Log Location**: `backend/logs/` (if enabled in `morgan`).
- **Backup Location**: `backend/backups/`.
- **Security**: All Admin API endpoints (`/api/admin/*`) are protected by JWT and strict Role checks.
