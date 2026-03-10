import { ConflictError, ForbiddenError } from '../errors';
import { ICategoryRepository } from '../repositories/ICategoryRepository';
import { IUserRoleRepository } from '../repositories/IUserRoleRepository';
import { ApplicationError } from '../ApplicationError.ts';
import { Category } from '../entities/Category';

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

    const existing = await this.categoryRepository.findBySlug(input.slug);
    if (existing) {
      throw new ConflictError(ApplicationError.CONFLICT, 'Slug already taken');
    }

    return this.categoryRepository.create({
      name: input.name,
      slug: input.slug,
      description: input.description,
      displayOrder: input.displayOrder,
    });
  }
}
