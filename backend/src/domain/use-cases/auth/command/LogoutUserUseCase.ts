import { IRefreshTokenRepository } from '../../../repositories/IRefreshTokenRepository';
import { IRefreshTokenService } from '../../../services/IRefreshTokenService';

export type LogoutInput = {
  refreshToken: string;
};

export class LogoutUserUseCase {
  constructor(
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly refreshTokenService: IRefreshTokenService,
  ) {}

  async execute(input: LogoutInput): Promise<void> {
    const tokenHash = this.refreshTokenService.hash(input.refreshToken);
    await this.refreshTokenRepository.revoke(tokenHash);
  }
}
