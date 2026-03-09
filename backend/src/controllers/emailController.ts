import { Request, Response } from 'express';

const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const FROM_EMAIL = 'noreply@kivity.app';

async function sendViaResend(to: string, subject: string, html: string): Promise<void> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: FROM_EMAIL, to, subject, html }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Resend API error: ${response.status} ${text}`);
  }
}

export const sendEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { to, subject, html } = req.body as { to: string; subject: string; html: string };

    if (!to || !subject || !html) {
      res.status(400).json({ error: 'to, subject, and html are required' });
      return;
    }

    await sendViaResend(to, subject, html);
    res.json({ success: true });
  } catch (error) {
    console.error('sendEmail error:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to send email' });
  }
};
