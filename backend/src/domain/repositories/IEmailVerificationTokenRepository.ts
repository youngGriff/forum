import { EmailVerificationToken } from '../entities/EmailVerificationToken';

export type CreateEmailVerificationTokenDTO = {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
};

export interface IEmailVerificationTokenRepository {
  create(dto: CreateEmailVerificationTokenDTO): Promise<EmailVerificationToken>;
  consumeActive(tokenHash: string): Promise<EmailVerificationToken | null>;
  revokeActiveForUser(userId: string): Promise<void>;
}
