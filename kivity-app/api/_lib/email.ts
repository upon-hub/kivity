/**
 * Shared email utility for Vercel API routes.
 * Supports Resend (default) and traditional SMTP via nodemailer.
 * Config is read from the SystemSetting table with a 5-minute TTL cache.
 */

import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

export interface SmtpConfig {
  provider: 'resend' | 'smtp';
  fromEmail: string;
  // Resend
  apiKey?: string;
  // SMTP
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  encryption?: 'tls' | 'ssl' | 'none';
}

let cachedConfig: SmtpConfig | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function getSmtpConfig(): Promise<SmtpConfig> {
  if (cachedConfig && Date.now() < cacheExpiry) return cachedConfig;

  const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  // Default config using env vars as fallback
  const config: SmtpConfig = {
    provider: 'resend',
    fromEmail: 'noreply@kivity.app',
    apiKey: process.env.RESEND_API_KEY,
  };

  if (supabaseUrl && serviceRoleKey) {
    try {
      const supabase = createClient(supabaseUrl, serviceRoleKey);
      const settingKeys = [
        'smtp.provider', 'smtp.fromEmail', 'smtp.apiKey',
        'smtp.host', 'smtp.port', 'smtp.username', 'smtp.password', 'smtp.encryption',
      ];
      const { data } = await supabase
        .from('SystemSetting')
        .select('key, value')
        .in('key', settingKeys);

      if (data) {
        const map: Record<string, string> = {};
        for (const row of data) map[row.key] = row.value;

        if (map['smtp.provider'] === 'smtp') config.provider = 'smtp';
        if (map['smtp.fromEmail']) config.fromEmail = map['smtp.fromEmail'];
        // DB key overrides env var for Resend API key
        if (map['smtp.apiKey']) config.apiKey = map['smtp.apiKey'];
        if (map['smtp.host']) config.host = map['smtp.host'];
        if (map['smtp.port']) config.port = parseInt(map['smtp.port'], 10);
        if (map['smtp.username']) config.username = map['smtp.username'];
        if (map['smtp.password']) config.password = map['smtp.password'];
        if (map['smtp.encryption']) config.encryption = map['smtp.encryption'] as SmtpConfig['encryption'];
      }
    } catch {
      // Non-fatal — use defaults
    }
  }

  cachedConfig = config;
  cacheExpiry = Date.now() + CACHE_TTL_MS;
  return config;
}

export function invalidateEmailCache(): void {
  cachedConfig = null;
  cacheExpiry = 0;
}

export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  const config = await getSmtpConfig();

  if (config.provider === 'smtp') {
    if (!config.host || !config.username || !config.password) {
      throw new Error('SMTP configuration incomplete: host, username, and password are required');
    }
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port ?? 587,
      secure: config.encryption === 'ssl',
      requireTLS: config.encryption !== 'ssl' && config.encryption !== 'none',
      auth: { user: config.username, pass: config.password },
    });
    await transporter.sendMail({
      from: config.fromEmail,
      to,
      subject,
      html,
    });
  } else {
    // Resend
    if (!config.apiKey) {
      throw new Error('Resend API key not configured. Set RESEND_API_KEY env var or configure via Admin → System Settings.');
    }
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: config.fromEmail,
        to,
        subject,
        html,
      }),
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Resend API error ${response.status}: ${text}`);
    }
  }
}
