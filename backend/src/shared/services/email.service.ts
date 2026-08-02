import { sendMail } from '@config/mailer';
import { env } from '@config/env';

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return map[char] ?? char;
  });
}

function layout(body: string): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px;">
      <div style="font-size:20px;font-weight:700;color:#1f2937;margin-bottom:16px;">${escapeHtml(env.appName)}</div>
      <div style="color:#374151;line-height:1.6;">${body}</div>
      <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;font-size:12px;color:#9ca3af;">
        ${escapeHtml(env.appName)} &middot; Please do not reply to this automated email.
      </div>
    </div>`;
}

export interface VerificationEmailParams {
  email: string;
  name: string;
  link: string;
}

export interface ResetPasswordEmailParams {
  email: string;
  name: string;
  link: string;
}

export const emailService = {
  async sendVerificationEmail(params: VerificationEmailParams): Promise<void> {
    const body = `
      <h2 style="margin:0 0 8px;">Verify your email</h2>
      <p>Hi ${escapeHtml(params.name)},</p>
      <p>Thank you for registering with ${escapeHtml(env.appName)}. Please confirm your email address by clicking the button below.</p>
      <a href="${escapeHtml(params.link)}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;margin:16px 0;">Verify Email</a>
      <p>If the button does not work, copy and paste this link into your browser:</p>
      <p style="word-break:break-all;color:#2563eb;">${escapeHtml(params.link)}</p>
      <p>This link expires in 24 hours.</p>`;
    await sendMail({
      to: params.email,
      subject: `Verify your email for ${env.appName}`,
      html: layout(body)
    });
  },

  async sendOtpEmail(email: string, name: string, otp: string): Promise<void> {
    const body = `
      <h2 style="margin:0 0 8px;">Your verification code</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>Use the following OTP to complete your request. It expires in ${env.security.otpExpiresInMin} minutes.</p>
      <div style="font-size:28px;font-weight:800;letter-spacing:6px;color:#1f2937;padding:12px 0;">${escapeHtml(otp)}</div>
      <p>Never share this code with anyone. If you did not request this, you can safely ignore this email.</p>`;
    await sendMail({
      to: email,
      subject: `Your ${env.appName} verification code`,
      html: layout(body)
    });
  },

  async sendPasswordResetEmail(params: ResetPasswordEmailParams): Promise<void> {
    const body = `
      <h2 style="margin:0 0 8px;">Reset your password</h2>
      <p>Hi ${escapeHtml(params.name)},</p>
      <p>We received a request to reset your password. Click the button below to choose a new one.</p>
      <a href="${escapeHtml(params.link)}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;margin:16px 0;">Reset Password</a>
      <p>If the button does not work, copy and paste this link into your browser:</p>
      <p style="word-break:break-all;color:#2563eb;">${escapeHtml(params.link)}</p>
      <p>This link expires in 1 hour. If you did not request this, please ignore this email.</p>`;
    await sendMail({
      to: params.email,
      subject: `Reset your ${env.appName} password`,
      html: layout(body)
    });
  },

  async sendPasswordChangedEmail(email: string, name: string): Promise<void> {
    const body = `
      <h2 style="margin:0 0 8px;">Password changed</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>Your ${env.appName} account password was successfully changed. If this was not you, please contact your administrator immediately.</p>`;
    await sendMail({
      to: email,
      subject: `Your ${env.appName} password was changed`,
      html: layout(body)
    });
  }
};
