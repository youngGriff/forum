import type { IEmailService } from '../../domain/services/IEmailService';
import { ConsoleEmailService } from '../services/ConsoleEmailService';
import { ResendEmailService } from '../services/ResendEmailService';
import { SmtpEmailService } from '../services/SmtpEmailService';

const requireEnv = (name: string, value: string | undefined, provider: string): string => {
  if (!value) {
    throw new Error(`${name} is required when EMAIL_PROVIDER=${provider}`);
  }

  return value;
};

export const createEmailService = (): IEmailService => {
  const emailProvider = (process.env.EMAIL_PROVIDER ?? 'resend').toLowerCase();

  if (emailProvider === 'resend') {
    const resendApiKey = requireEnv('RESEND_API_KEY', process.env.RESEND_API_KEY, 'resend');
    const emailFrom = requireEnv('EMAIL_FROM', process.env.EMAIL_FROM, 'resend');

    return new ResendEmailService(resendApiKey, emailFrom);
  }

  if (emailProvider === 'smtp') {
    const smtpHost = requireEnv('SMTP_HOST', process.env.SMTP_HOST, 'smtp');
    const smtpPortRaw = requireEnv('SMTP_PORT', process.env.SMTP_PORT, 'smtp');
    const smtpPort = Number(smtpPortRaw);
    if (!Number.isFinite(smtpPort)) {
      throw new Error('SMTP_PORT must be a valid number');
    }

    const emailFrom = requireEnv('EMAIL_FROM', process.env.EMAIL_FROM, 'smtp');
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if ((smtpUser && !smtpPass) || (!smtpUser && smtpPass)) {
      throw new Error('SMTP_USER and SMTP_PASS must be provided together');
    }

    return new SmtpEmailService({
      host: smtpHost,
      port: smtpPort,
      secure: (process.env.SMTP_SECURE ?? 'false').toLowerCase() === 'true',
      from: emailFrom,
      user: smtpUser,
      pass: smtpPass,
    });
  }

  if (emailProvider === 'console') {
    return new ConsoleEmailService();
  }

  throw new Error('EMAIL_PROVIDER must be one of: resend, smtp, console');
};
