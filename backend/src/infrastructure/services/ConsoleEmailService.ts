import {
  IEmailService,
  SendEmailVerificationInput,
  SendPasswordResetInput,
} from '../../domain/services/IEmailService';

export class ConsoleEmailService implements IEmailService {
  async sendEmailVerification(input: SendEmailVerificationInput): Promise<void> {
    console.info(
      `[EMAIL VERIFICATION] to=${input.email} user=${input.username} link=${input.verificationUrl}`,
    );
  }

  async sendPasswordReset(input: SendPasswordResetInput): Promise<void> {
    console.info(
      `[PASSWORD RESET] to=${input.email} user=${input.username} link=${input.resetUrl}`,
    );
  }
}
