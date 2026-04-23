import nodemailer from 'nodemailer';
import {
  IEmailService,
  SendEmailVerificationInput,
  SendPasswordResetInput,
} from '../../domain/services/IEmailService';

type SmtpEmailServiceOptions = {
  host: string;
  port: number;
  secure: boolean;
  from: string;
  user?: string;
  pass?: string;
};

export class SmtpEmailService implements IEmailService {
  private readonly transporter: { sendMail: (input: unknown) => Promise<void> };
  private readonly from: string;

  constructor(options: SmtpEmailServiceOptions) {
    this.from = options.from;
    this.transporter = nodemailer.createTransport({
      host: options.host,
      port: options.port,
      secure: options.secure,
      auth:
        options.user && options.pass
          ? {
              user: options.user,
              pass: options.pass,
            }
          : undefined,
    });
  }

  async sendEmailVerification(input: SendEmailVerificationInput): Promise<void> {
    await this.transporter.sendMail({
      from: this.from,
      to: input.email,
      subject: 'Verify your email',
      text: [
        `Hello ${input.username},`,
        'Please verify your email to activate your account.',
        `Verify email: ${input.verificationUrl}`,
        "If you didn't request this, ignore this email.",
      ].join('\n'),
      html: `
        <p>Hello ${escapeHtml(input.username)},</p>
        <p>Please verify your email to activate your account.</p>
        <p><a href="${input.verificationUrl}">Verify email</a></p>
        <p>If you didn't request this, ignore this email.</p>
      `,
    });
  }

  async sendPasswordReset(input: SendPasswordResetInput): Promise<void> {
    await this.transporter.sendMail({
      from: this.from,
      to: input.email,
      subject: 'Reset your password',
      text: [
        `Hello ${input.username},`,
        'We received a password reset request for your account.',
        `Reset password: ${input.resetUrl}`,
        "If you didn't request this, ignore this email.",
      ].join('\n'),
      html: `
        <p>Hello ${escapeHtml(input.username)},</p>
        <p>We received a password reset request for your account.</p>
        <p><a href="${input.resetUrl}">Reset password</a></p>
        <p>If you didn't request this, ignore this email.</p>
      `,
    });
  }
}

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
