import { Ban } from '../entities/Ban';

export type CreateBanDTO = {
  userId: string;
  bannedBy: string;
  reason: string;
  expiresAt: Date | null;
};

export interface IBanRepository {
  create(dto: CreateBanDTO): Promise<Ban>;
  revoke(banId: string, revokedBy: string): Promise<void>;
  findActiveByUserId(userId: string): Promise<Ban | null>;
  findByUserId(userId: string): Promise<Ban[]>;
  assertCanWrite(userId: string): Promise<void>;
}
