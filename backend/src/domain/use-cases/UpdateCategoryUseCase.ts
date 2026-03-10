import { ConflictError, ForbiddenError, NotFoundError } from '../errors';
import { ICategoryRepository } from '../repositories/ICategoryRepository';
import { IUserRoleRepository } from '../repositories/IUserRoleRepository';
import { ApplicationError } from '../ApplicationError.ts';
import { Category } from '../entities/Category';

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

    const existing = await this.categoryRepository.findById(input.id);
    if (!existing) {
      throw new NotFoundError('Category not found');
    }

    if (input.slug && input.slug !== existing.slug) {
      const other = await this.categoryRepository.findBySlug(input.slug);
      if (other && other.id !== existing.id) {
        throw new ConflictError(ApplicationError.CONFLICT, 'Slug already taken');
      }
    }

    return this.categoryRepository.update(input.id, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.slug !== undefined ? { slug: input.slug } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
    });
  }
}
