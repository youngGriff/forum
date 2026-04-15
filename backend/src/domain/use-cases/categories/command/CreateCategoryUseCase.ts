import { AppError, ConflictError, ForbiddenError } from '../../../errors';
import { ICategoryRepository } from '../../../repositories/ICategoryRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { ApplicationError } from '../../../ApplicationError';
import { Category } from '../../../entities/Category';

export type CreateCategoryInput = {
  requesterId: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
};

export class CreateCategoryUseCase {
  constructor(
    private readonly categoryRepository: ICategoryRepository,
    private readonly userRoleRepository: IUserRoleRepository,
  ) {}

  async execute(input: CreateCategoryInput): Promise<Category> {
    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    const isAdmin = roles.some((role) => role.role === 'admin' && role.categoryId === null);
    if (!isAdmin) {
      throw new ForbiddenError('Admin only');
    }

    const name = input.name.trim();
    const slug = normalizeSlug(input.slug);
    const description = input.description.trim();

    if (!slug) {
      throw new AppError(ApplicationError.BAD_REQUEST, 'Invalid slug');
    }

    const existing = await this.categoryRepository.findBySlug(slug);
    if (existing) {
      throw new ConflictError(ApplicationError.CONFLICT, 'Slug already taken');
    }

    return this.categoryRepository.create({
      name,
      slug,
      description,
      displayOrder: input.displayOrder,
    });
  }
}

const normalizeSlug = (raw: string): string => {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};
