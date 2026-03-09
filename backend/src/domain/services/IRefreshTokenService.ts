export type GeneratedRefreshToken = {
  raw: string;
  hash: string;
  expiresAt: Date;
};

export interface IRefreshTokenService {
  generate(expiresInDays: number): GeneratedRefreshToken;
  hash(raw: string): string;
}
