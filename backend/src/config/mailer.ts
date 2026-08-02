import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { env } from '@config/env';
import { Logger } from '@config/logger';

let transporter: Transporter | null = null;

export function getMailTransporter(): Transporter {
  if (!transporter) {

    // ===== DEBUG START =====
    console.log("========== SMTP CONFIG ==========");
    console.log({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.secure,
      user: env.mail.user,
      passLength: env.mail.pass.length,
      from: env.mail.from,
    });
    console.log("=================================");
    // ===== DEBUG END =====

    transporter = nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.secure,
      auth: {
        user: env.mail.user,
        pass: env.mail.pass,
      },
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
    });

    if (!env.isTest) {
      transporter.verify((error) => {
        if (error) {
          console.error("SMTP VERIFY ERROR:", error);
          Logger.error("SMTP transport verification failed", error);
        } else {
          console.log("✅ SMTP VERIFIED");
          Logger.info("SMTP transport ready");
        }
      });
    }
  }

  return transporter;
}

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

export const emailCapture: SendMailOptions[] = [];

export async function sendMail(options: SendMailOptions): Promise<void> {
  if (env.isTest) {
    emailCapture.push(options);
    return;
  }

  const client = getMailTransporter();

  await client.sendMail({
    from: env.mail.from,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
    attachments: options.attachments,
  });
}

export default getMailTransporter;