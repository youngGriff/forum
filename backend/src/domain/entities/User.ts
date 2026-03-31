export type User = {
  id: string;
  email: string;
  username: string;
  passwordHash: string;
  avatarUrl: string | null;
  avatarFileId: string | null;
  emailVerifiedAt: Date | null;
  deletedAt: Date | null;
  deletedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type PublicUser = {
  id: string;
  username: string;
  avatarUrl: string | null;
};
