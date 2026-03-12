import { asc, eq } from 'drizzle-orm';
import { Db } from '../db';
import { categories } from '../db/schema';
import { Category } from '../../domain/entities/Category';
import { ICategoryRepository } from '../../domain/repositories/ICategoryRepository';

export class DrizzleCategoryRepository implements ICategoryRepository {
  constructor(private readonly db: Db) {}

  async findAll(): Promise<Category[]> {
    return this.db
      .select()
      .from(categories)
      .orderBy(asc(categories.displayOrder), asc(categories.name));
  }

  async findById(id: string): Promise<Category | null> {
    const rows = await this.db.select().from(categories).where(eq(categories.id, id)).limit(1);
    return rows[0] ?? null;
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const rows = await this.db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
    return rows[0] ?? null;
  }

  async create(input: {
    name: string;
    slug: string;
    description: string;
    displayOrder: number;
  }): Promise<Category> {
    const rows = await this.db
      .insert(categories)
      .values({
        name: input.name,
        slug: input.slug,
        description: input.description,
        displayOrder: input.displayOrder,
      })
      .returning();
    return rows[0];
  }

  async update(
    id: string,
    input: Partial<{
      name: string;
      slug: string;
      description: string;
      displayOrder: number;
    }>,
  ): Promise<Category> {
    const rows = await this.db
      .update(categories)
      .set({
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
      })
      .where(eq(categories.id, id))
      .returning();
    return rows[0];
  }
}
