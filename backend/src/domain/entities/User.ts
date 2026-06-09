import { FileVariantName } from './File';

export type UserAvatarVariants = Partial<Record<FileVariantName, string>>;

export type UserAvatarPayload = {
  fileType: number;
  variants: UserAvatarVariants;
};

export type User = {
  id: string;
  email: string;
  username: string;
  passwordHash: string;
  avatar: UserAvatarPayload | null;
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
  avatar: UserAvatarPayload | null;
};
