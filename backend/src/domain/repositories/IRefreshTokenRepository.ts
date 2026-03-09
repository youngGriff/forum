import { RefreshToken } from '../entities/RefreshToken';

export type CreateRefreshTokenDTO = {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
};

export interface IRefreshTokenRepository {
  create(dto: CreateRefreshTokenDTO): Promise<RefreshToken>;
  findByTokenHash(tokenHash: string): Promise<RefreshToken | null>;
  revoke(tokenHash: string): Promise<void>;
  revokeAllForUser(userId: string): Promise<void>;
  rotate(oldTokenHash: string, nextToken: CreateRefreshTokenDTO): Promise<void>;
}
