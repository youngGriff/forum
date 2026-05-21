import { asc, count, eq, isNull, sql } from 'drizzle-orm';
import { Db } from '../db';
import { categories, threads } from '../db/schema';
import { Category } from '../../domain/entities/Category';
import { ICategoryRepository } from '../../domain/repositories/ICategoryRepository';
import { ForumHomeCategory } from '../../domain/types/ForumHomeCategory';

export class DrizzleCategoryRepository implements ICategoryRepository {
  constructor(private readonly db: Db) {}

  async findAll(): Promise<Category[]> {
    return this.db
      .select()
      .from(categories)
      .orderBy(asc(categories.displayOrder), asc(categories.name));
  }

  async findFeatured(limit: number): Promise<ForumHomeCategory[]> {
    const rows = await this.db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        displayOrder: categories.displayOrder,
        threadCount: count(threads.id),
      })
      .from(categories)
      .leftJoin(
        threads,
        sql`${threads.categoryId} = ${categories.id} and ${threads.deletedAt} is null`,
      )
      .groupBy(categories.id)
      .orderBy(asc(categories.displayOrder), asc(categories.name))
      .limit(limit);

    return rows.map((row) => ({
      ...row,
      threadCount: Number(row.threadCount ?? 0),
    }));
  }

  async countAll(): Promise<number> {
    const rows = await this.db.select({ count: count() }).from(categories);
    return Number(rows[0]?.count ?? 0);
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
