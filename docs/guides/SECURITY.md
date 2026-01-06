# Security Guide

## Overview

This document outlines the security measures implemented in Kivity to protect against DDoS attacks, brute force attacks, and other cyber threats.

## Security Features

### 1. Rate Limiting

**Client-Side Rate Limiting:**
- **Login Attempts**: Maximum 5 failed attempts per 15 minutes per email/IP
- **Registration Attempts**: Maximum 5 attempts per 15 minutes per email/IP
- **Password Reset**: Maximum 5 requests per 15 minutes per email/IP
- **API Requests**: Maximum 10 requests per minute per IP

**Block Duration:**
- After exceeding max attempts: 30 minutes block
- Automatic cleanup of expired entries every 5 minutes

**Implementation:**
- In-memory rate limiting (client-side)
- For production, consider using Redis or Firestore for distributed rate limiting

### 2. Authentication Security

#### Email/Password Authentication
- **Email Validation**: RFC 5321 compliant email format validation
- **Password Strength**: Minimum 8 characters with complexity requirements
  - At least one lowercase letter
  - At least one uppercase letter
  - At least one number
  - At least one special character
- **Rate Limiting**: Applied to all authentication endpoints
- **Failed Attempt Tracking**: Tracks failed login attempts per email and IP

#### Google Sign-In
- **OAuth 2.0**: Secure OAuth flow with Google
- **Account Selection**: Forces account selection prompt
- **Rate Limiting**: Applied to Google sign-in attempts
- **Scope Limitation**: Only requests email and profile scopes

#### Password Reset
- **Email Enumeration Prevention**: Generic error messages to prevent email discovery
- **Rate Limiting**: Prevents abuse of password reset functionality
- **Secure Email Links**: Firebase handles secure token generation

### 3. Firebase Security Rules

#### Firestore Rules
- **Request Size Limits**: Maximum 100KB per document write
- **Field Validation**: Prevents unauthorized field modifications
- **Admin-Only Operations**: Critical operations restricted to admins
- **User Data Isolation**: Users can only access their own data

#### Key Security Rules:
```javascript
// Users can only modify their own profile (limited fields)
allow update: if (isAdmin() || 
                  (isLoggedIn() && request.auth.uid == userId)) &&
               isValidRequest() &&
               // Prevent changing critical fields unless admin
               (isAdmin() || 
                (request.resource.data.diff(resource.data).affectedKeys()
                 .hasOnly(['displayName', 'photoURL', 'preferences', ...])));
```

### 4. HTTP Security Headers

Configured in `firebase.json`:
- **X-Frame-Options**: DENY (prevents clickjacking)
- **X-Content-Type-Options**: nosniff (prevents MIME sniffing)
- **X-XSS-Protection**: 1; mode=block (XSS protection)
- **Strict-Transport-Security**: max-age=31536000; includeSubDomains; preload (HSTS)
- **Content-Security-Policy**: Restricts resource loading
- **Referrer-Policy**: strict-origin-when-cross-origin
- **Permissions-Policy**: Restricts browser features

### 5. Cloud Functions Security

#### Rate Limiting
- **Request Validation**: Size limits on all function inputs
- **Authentication Required**: All functions require authentication
- **IP-based Rate Limiting**: Tracks requests per IP address

#### Input Validation
- **Request Size**: Maximum 10KB per request
- **Input Sanitization**: Removes potentially dangerous characters
- **Type Validation**: Validates data types and formats

### 6. DDoS Protection

#### Google Cloud Platform (GCP) Native Protection
- **Firebase Hosting**: Automatically protected by Google's DDoS mitigation
- **Cloud Load Balancing**: Distributed traffic handling
- **Auto-scaling**: Automatic scaling to handle traffic spikes

#### Application-Level Protection
- **Rate Limiting**: Prevents excessive requests from single sources
- **Request Size Limits**: Prevents large payload attacks
- **Connection Limits**: Firebase handles connection limits

### 7. Brute Force Protection

#### Login Protection
- **Failed Attempt Tracking**: Tracks failed login attempts
- **Progressive Delays**: Blocks after 5 failed attempts
- **IP and Email Tracking**: Dual-layer protection
- **Account Lockout**: Temporary account lockout after max attempts

#### Password Reset Protection
- **Rate Limiting**: Prevents enumeration attacks
- **Generic Error Messages**: Prevents email discovery
- **Cooldown Period**: Enforced between reset requests

### 8. Data Protection

#### Input Sanitization
- **HTML Tag Removal**: Removes potential XSS vectors
- **Length Limits**: Maximum 1000 characters per input field
- **Type Validation**: Ensures correct data types

#### Output Encoding
- **React Auto-escaping**: React automatically escapes output
- **No InnerHTML**: Avoids dangerous HTML injection

### 9. Google Platform Security

#### Firebase Authentication
- **Secure Token Management**: Firebase handles token generation and validation
- **Session Management**: Secure session handling
- **Multi-factor Authentication**: Supported (can be enabled)

#### Firestore Security
- **Server-Side Rules**: All data access validated server-side
- **Encryption in Transit**: TLS/SSL encryption
- **Encryption at Rest**: Google Cloud encryption

### 10. Monitoring and Logging

#### Security Events Logged
- Failed login attempts
- Rate limit violations
- Unauthorized access attempts
- Admin actions (audit trail)

#### Firebase Console
- Monitor authentication events
- Review security rules violations
- Track API usage

## Best Practices

### For Developers

1. **Never Trust Client-Side Validation**: Always validate on server
2. **Use Parameterized Queries**: Prevents injection attacks
3. **Sanitize All Inputs**: Clean user input before processing
4. **Implement Least Privilege**: Users should only access what they need
5. **Regular Security Audits**: Review security rules and code regularly

### For Administrators

1. **Monitor Failed Logins**: Watch for suspicious patterns
2. **Review Audit Logs**: Regularly check admin audit logs
3. **Update Security Rules**: Keep rules up to date
4. **Enable App Check**: Consider enabling Firebase App Check
5. **Regular Backups**: Ensure data is regularly backed up

## Security Checklist

- [x] Rate limiting on authentication endpoints
- [x] Password strength validation
- [x] Email format validation
- [x] Input sanitization
- [x] Security headers configured
- [x] Firestore security rules
- [x] Request size limits
- [x] Failed attempt tracking
- [x] Generic error messages (prevent enumeration)
- [x] HSTS header
- [x] CSP header
- [x] XSS protection
- [x] Clickjacking protection

## Future Enhancements

1. **Firebase App Check**: Enable App Check for additional protection
2. **reCAPTCHA**: Add reCAPTCHA to login/register forms
3. **Redis Rate Limiting**: Move to distributed rate limiting
4. **WAF Integration**: Consider Cloud Armor for advanced DDoS protection
5. **MFA**: Enable multi-factor authentication
6. **IP Whitelisting**: For admin functions
7. **Security Monitoring**: Real-time security event monitoring
8. **Penetration Testing**: Regular security audits

## Incident Response

### If Under Attack

1. **Monitor Firebase Console**: Check for unusual activity
2. **Review Rate Limit Logs**: Identify attack patterns
3. **Block IPs**: Manually block malicious IPs if needed
4. **Enable App Check**: Additional protection layer
5. **Contact Support**: Reach out to Firebase support if needed

### Reporting Security Issues

If you discover a security vulnerability, please report it to: security@kivity.app

## References

- [Firebase Security Rules](https://firebase.google.com/docs/rules)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Google Cloud Security](https://cloud.google.com/security)
- [Firebase Security Best Practices](https://firebase.google.com/docs/database/security)
