export type Role = 'admin' | 'moderator' | 'member';

export type UserRole = {
  id: string;
  userId: string;
  categoryId: string | null;
  role: Role;
  createdAt: Date;
};
