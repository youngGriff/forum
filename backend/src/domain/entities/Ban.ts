export type Ban = {
  id: string;
  userId: string;
  bannedBy: string;
  reason: string;
  expiresAt: Date | null;
  createdAt: Date;
  revokedAt: Date | null;
  revokedBy: string | null;
};
