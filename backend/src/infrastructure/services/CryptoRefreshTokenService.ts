import crypto from 'crypto';
import {
  GeneratedRefreshToken,
  IRefreshTokenService,
} from '../../domain/services/IRefreshTokenService';

export class CryptoRefreshTokenService implements IRefreshTokenService {
  generate(expiresInDays: number): GeneratedRefreshToken {
    const raw = crypto.randomBytes(32).toString('hex');
    const hash = this.hash(raw);
    const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);
    return { raw, hash, expiresAt };
  }

  hash(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }
}
