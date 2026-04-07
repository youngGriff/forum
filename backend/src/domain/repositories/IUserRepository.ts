import { PublicUser, User } from '../entities/User';

export type CreateUserDTO = {
  email: string;
  username: string;
  passwordHash: string;
  avatarFileId?: string | null;
};

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  searchPublicByUsernamePrefix(query: string, limit: number): Promise<PublicUser[]>;
  findPublicByUsernames(usernames: string[]): Promise<PublicUser[]>;
  findPublicByIds(ids: string[]): Promise<PublicUser[]>;
  create(dto: CreateUserDTO): Promise<User>;
  markEmailVerified(userId: string): Promise<void>;
  updateProfile(
    userId: string,
    patch: { username?: string; avatarFileId?: string | null },
  ): Promise<void>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
  softDelete(userId: string, deletedBy: string): Promise<void>;
}
