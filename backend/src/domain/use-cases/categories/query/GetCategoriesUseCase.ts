import { Category } from '../../../entities/Category';
import { ICategoryRepository } from '../../../repositories/ICategoryRepository';

export class GetCategoriesUseCase {
  constructor(private readonly categoryRepository: ICategoryRepository) {}

  async execute(): Promise<Category[]> {
    return this.categoryRepository.findAll();
  }
}
