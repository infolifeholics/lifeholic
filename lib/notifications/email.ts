import nodemailer from 'nodemailer';
import { adminDb } from '@/lib/firebase-admin';

export interface EmailConfig {
  smtp_host?: string;
  smtp_port?: number;
  smtp_user?: string;
  smtp_password?: string;
  smtp_from?: string;
  business_name?: string;
}

export async function getEmailConfig(): Promise<EmailConfig> {
  // 1. Check environment variables first (Prioritize direct SMTP config)
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
    return {
      smtp_host: process.env.SMTP_HOST,
      smtp_port: Number(process.env.SMTP_PORT || 465),
      smtp_user: process.env.SMTP_USER,
      smtp_password: process.env.SMTP_PASSWORD,
      smtp_from: process.env.SMTP_FROM || `"${process.env.NEXT_PUBLIC_ORG_NAME || 'TheLifeHolics'}" <${process.env.SMTP_USER}>`,
    };
  }

  try {
    // Attempt to load settings/notifications from adminDb
    const settingsSnap = await adminDb.collection('settings').doc('notifications').get();
    if (settingsSnap.exists) {
      const data = settingsSnap.data() || {};
      if (data.smtp_host && data.smtp_user) {
        return {
          smtp_host: data.smtp_host,
          smtp_port: Number(data.smtp_port || 465),
          smtp_user: data.smtp_user,
          smtp_password: data.smtp_password,
          smtp_from: data.smtp_from || `"${data.sender_name || 'TheLifeHolics'}" <${data.smtp_user}>`,
        };
      }
    }

    // Fall back to settings/global from adminDb
    const globalSnap = await adminDb.collection('settings').doc('global').get();
    if (globalSnap.exists) {
      const data = globalSnap.data() || {};
      if (data.smtp_host && data.smtp_user) {
        return {
          smtp_host: data.smtp_host,
          smtp_port: Number(data.smtp_port || 465),
          smtp_user: data.smtp_user,
          smtp_password: data.smtp_password,
          smtp_from: data.smtp_from || `"${data.business_name || 'TheLifeHolics'}" <${data.smtp_user}>`,
        };
      }
    }
  } catch (e) {
    console.error('[EmailConfig] Error reading settings from firestore:', e);
  }

  // Fall back to environment variables (if somehow partially configured in env)
  return {
    smtp_host: process.env.SMTP_HOST,
    smtp_port: Number(process.env.SMTP_PORT || 465),
    smtp_user: process.env.SMTP_USER,
    smtp_password: process.env.SMTP_PASSWORD,
    smtp_from: process.env.SMTP_FROM || '"LifeHolics" <support@thelifeholics.com>',
  };
}

export async function sendEmail(
  to: string,
  subject: string,
  html: string,
  attachments?: { filename: string; path: string }[]
): Promise<any> {
  const config = await getEmailConfig();

  if (!config.smtp_host || !config.smtp_user || !config.smtp_password) {
    console.warn('[Email] SMTP settings not configured. Skipping email dispatch.');
    return { skipped: true, reason: 'SMTP credentials missing' };
  }

  const transporter = nodemailer.createTransport({
    host: config.smtp_host,
    port: config.smtp_port,
    secure: config.smtp_port === 465,
    auth: {
      user: config.smtp_user,
      pass: config.smtp_password,
    },
  });

  let targetTo = to;
  let finalSubject = subject;
  const isDummy = to.includes('example.com') || to.includes('test.com') || to.includes('dummy');
  const isAdminEmail = to.toLowerCase() === (process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL || 'support@thelifeholics.com').toLowerCase();
  if (process.env.EMAIL_DEMO_MODE === 'true' && isDummy && !isAdminEmail) {
    targetTo = process.env.EMAIL_DEMO_RECIPIENT || 'support@thelifeholics.com';
    finalSubject = `DEMO - [To: ${to}] - ${subject}`;
  }

  const info = await transporter.sendMail({
    from: config.smtp_from,
    to: targetTo,
    subject: finalSubject,
    html,
    ...(attachments && attachments.length > 0 ? { attachments } : {}),
  });

  return info;
}
