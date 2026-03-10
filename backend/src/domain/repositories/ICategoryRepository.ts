import { Category } from '../entities/Category';

export interface ICategoryRepository {
  findAll(): Promise<Category[]>;
  findById(id: string): Promise<Category | null>;
  findBySlug(slug: string): Promise<Category | null>;
  create(input: {
    name: string;
    slug: string;
    description: string;
    displayOrder: number;
  }): Promise<Category>;
  update(
    id: string,
    input: Partial<{
      name: string;
      slug: string;
      description: string;
      displayOrder: number;
    }>,
  ): Promise<Category>;
}
