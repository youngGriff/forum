import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../../errors';
import { ICategoryRepository } from '../../../repositories/ICategoryRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { ApplicationError } from '../../../ApplicationError';
import { Category } from '../../../entities/Category';

export type UpdateCategoryInput = {
  requesterId: string;
  id: string;
  name?: string;
  slug?: string;
  description?: string;
  displayOrder?: number;
};

export class UpdateCategoryUseCase {
  constructor(
    private readonly categoryRepository: ICategoryRepository,
    private readonly userRoleRepository: IUserRoleRepository,
  ) {}

  async execute(input: UpdateCategoryInput): Promise<Category> {
    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    const isAdmin = roles.some((role) => role.role === 'admin' && role.categoryId === null);
    if (!isAdmin) {
      throw new ForbiddenError('Admin only');
    }

    if (
      input.name === undefined &&
      input.slug === undefined &&
      input.description === undefined &&
      input.displayOrder === undefined
    ) {
      throw new AppError(ApplicationError.BAD_REQUEST, 'No fields to update');
    }

    const existing = await this.categoryRepository.findById(input.id);
    if (!existing) {
      throw new NotFoundError('Category not found');
    }

    const slug = input.slug !== undefined ? normalizeSlug(input.slug) : undefined;
    if (slug !== undefined && !slug) {
      throw new AppError(ApplicationError.BAD_REQUEST, 'Invalid slug');
    }

    if (slug && slug !== existing.slug) {
      const other = await this.categoryRepository.findBySlug(slug);
      if (other && other.id !== existing.id) {
        throw new ConflictError(ApplicationError.CONFLICT, 'Slug already taken');
      }
    }

    return this.categoryRepository.update(input.id, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(slug !== undefined ? { slug } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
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
