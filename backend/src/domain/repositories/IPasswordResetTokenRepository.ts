import { PasswordResetToken } from '../entities/PasswordResetToken';

export type CreatePasswordResetTokenDTO = {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
};

export interface IPasswordResetTokenRepository {
  create(dto: CreatePasswordResetTokenDTO): Promise<PasswordResetToken>;
  consumeActive(tokenHash: string): Promise<PasswordResetToken | null>;
  revokeActiveForUser(userId: string): Promise<void>;
}
