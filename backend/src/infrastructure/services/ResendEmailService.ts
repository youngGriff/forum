import {
  IEmailService,
  SendEmailVerificationInput,
  SendPasswordResetInput,
} from '../../domain/services/IEmailService';

type ResendSendEmailPayload = {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text: string;
};

export class ResendEmailService implements IEmailService {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    private readonly apiBaseUrl: string = 'https://api.resend.com',
  ) {}

  async sendEmailVerification(input: SendEmailVerificationInput): Promise<void> {
    const subject = 'Verify your email';
    const html = `
      <p>Hello ${escapeHtml(input.username)},</p>
      <p>Please verify your email to activate your account.</p>
      <p><a href="${input.verificationUrl}">Verify email</a></p>
      <p>If you didn't request this, ignore this email.</p>
    `;
    const text = [
      `Hello ${input.username},`,
      'Please verify your email to activate your account.',
      `Verify email: ${input.verificationUrl}`,
      "If you didn't request this, ignore this email.",
    ].join('\n');

    await this.send({
      from: this.from,
      to: [input.email],
      subject,
      html,
      text,
    });
  }

  async sendPasswordReset(input: SendPasswordResetInput): Promise<void> {
    const subject = 'Reset your password';
    const html = `
      <p>Hello ${escapeHtml(input.username)},</p>
      <p>We received a password reset request for your account.</p>
      <p><a href="${input.resetUrl}">Reset password</a></p>
      <p>If you didn't request this, ignore this email.</p>
    `;
    const text = [
      `Hello ${input.username},`,
      'We received a password reset request for your account.',
      `Reset password: ${input.resetUrl}`,
      "If you didn't request this, ignore this email.",
    ].join('\n');

    await this.send({
      from: this.from,
      to: [input.email],
      subject,
      html,
      text,
    });
  }

  private async send(payload: ResendSendEmailPayload): Promise<void> {
    const response = await fetch(`${this.apiBaseUrl}/emails`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      return;
    }

    const responseText = await response.text();
    throw new Error(`Resend send failed with status ${response.status}: ${responseText}`);
  }
}

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
