import { Category } from '../entities/Category';
import { ForumHomeCategory } from '../types/ForumHomeCategory.js';

export interface ICategoryRepository {
  findAll(): Promise<Category[]>;
  findFeatured(limit: number): Promise<ForumHomeCategory[]>;
  countAll(): Promise<number>;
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
