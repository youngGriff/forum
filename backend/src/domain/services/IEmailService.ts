export type SendEmailVerificationInput = {
  email: string;
  username: string;
  verificationUrl: string;
};

export type SendPasswordResetInput = {
  email: string;
  username: string;
  resetUrl: string;
};

export interface IEmailService {
  sendEmailVerification(input: SendEmailVerificationInput): Promise<void>;
  sendPasswordReset(input: SendPasswordResetInput): Promise<void>;
}
