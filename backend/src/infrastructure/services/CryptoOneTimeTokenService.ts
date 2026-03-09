import crypto from 'crypto';
import {
  GeneratedOneTimeToken,
  IOneTimeTokenService,
} from '../../domain/services/IOneTimeTokenService';

export class CryptoOneTimeTokenService implements IOneTimeTokenService {
  generate(expiresInMinutes: number): GeneratedOneTimeToken {
    const raw = crypto.randomBytes(32).toString('hex');
    const hash = this.hash(raw);
    const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);
    return { raw, hash, expiresAt };
  }

  hash(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }
}
