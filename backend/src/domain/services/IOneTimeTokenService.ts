export type GeneratedOneTimeToken = {
  raw: string;
  hash: string;
  expiresAt: Date;
};

export interface IOneTimeTokenService {
  generate(expiresInMinutes: number): GeneratedOneTimeToken;
  hash(raw: string): string;
}
