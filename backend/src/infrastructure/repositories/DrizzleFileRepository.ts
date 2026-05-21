import { and, eq, isNull } from 'drizzle-orm';
import type { CreateFileDTO, IFileRepository } from '../../domain/repositories/IFileRepository';
import type { File } from '../../domain/entities/File';
import { Db } from '../db';
import { files } from '../db/schema';

export class DrizzleFileRepository implements IFileRepository {
  constructor(private readonly db: Db) {}

  async create(dto: CreateFileDTO): Promise<File> {
    const rows = await this.db
      .insert(files)
      .values({
        bucket: dto.bucket,
        storageKey: dto.storageKey,
        publicUrl: dto.publicUrl,
        type: dto.type,
        originalName: dto.originalName,
        mimeType: dto.mimeType,
        size: dto.size,
        createdBy: dto.createdBy ?? null,
      })
      .onConflictDoUpdate({
        target: [files.bucket, files.storageKey],
        set: {
          publicUrl: dto.publicUrl,
          type: dto.type,
          originalName: dto.originalName,
          mimeType: dto.mimeType,
          size: dto.size,
          createdBy: dto.createdBy ?? null,
          deletedAt: null,
        },
      })
      .returning();

    return rows[0] as File;
  }

  async findById(id: string): Promise<File | null> {
    const rows = await this.db
      .select()
      .from(files)
      .where(and(eq(files.id, id), isNull(files.deletedAt)))
      .limit(1);

    return rows[0] ?? null;
  }

  async softDelete(id: string): Promise<void> {
    await this.db
      .update(files)
      .set({
        deletedAt: new Date(),
      })
      .where(eq(files.id, id));
  }
}
