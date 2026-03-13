import { Request, Response } from 'express';
import { z } from 'zod';
import prisma from '../prisma';

const EmailSchema = z.object({
  to:      z.string().email(),
  subject: z.string().max(200),
  html:    z.string().max(50_000),
});

interface SmtpConfig { apiKey: string; fromEmail: string; }
let smtpCache: SmtpConfig | null = null;
let smtpCacheExpiry = 0;

async function getSmtpConfig(): Promise<SmtpConfig> {
  if (smtpCache && Date.now() < smtpCacheExpiry) return smtpCache;

  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: ['smtp.apiKey', 'smtp.fromEmail'] } },
  });
  const map = Object.fromEntries(rows.map(r => [r.key, r.value]));

  smtpCache = {
    apiKey:    map['smtp.apiKey']    || process.env.RESEND_API_KEY || '',
    fromEmail: map['smtp.fromEmail'] || 'noreply@kivity.app',
  };
  smtpCacheExpiry = Date.now() + 5 * 60 * 1000;
  return smtpCache;
}

/** Call this after saving smtp.* settings to SystemSetting to invalidate the in-memory cache. */
export function invalidateSmtpCache(): void {
  smtpCache = null;
  smtpCacheExpiry = 0;
}

async function sendViaResend(to: string, subject: string, html: string): Promise<void> {
  const config = await getSmtpConfig();
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: config.fromEmail, to, subject, html }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Resend API error: ${response.status} ${text}`);
  }
}

export const sendEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = EmailSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid request', details: parsed.error.flatten() });
      return;
    }
    const { to, subject, html } = parsed.data;

    await sendViaResend(to, subject, html);
    res.json({ success: true });
  } catch (error) {
    console.error('sendEmail error:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to send email' });
  }
};
