import { randomUUID } from 'node:crypto';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IFileRepository } from '../../../repositories/IFileRepository';
import { IFileStorage } from '../../../services/IFileStorage';
import { ILogger } from '../../../services/ILogger';
import type { File } from '../../../entities/File';

const MIME_TYPE_EXTENSION_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const toAltText = (originalName: string) => {
  const withoutExtension = originalName.replace(/\.[^.]+$/, '');
  const normalized = withoutExtension
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return normalized.slice(0, 80) || 'image';
};

const toInlineMarkdown = (altText: string, url: string) => `![${altText}](${url})`;

export type UploadPostImageInput = {
  userId: string;
  file: {
    buffer: Uint8Array;
    mimeType: string;
    originalName: string;
  };
};

export type UploadPostImageOutput = {
  url: string;
  markdown: string;
  altText: string;
};

export class UploadPostImageUseCase {
  constructor(
    private readonly banRepository: IBanRepository,
    private readonly fileStorage: IFileStorage,
    private readonly fileRepository: IFileRepository,
    private readonly bucket: string,
    private readonly logger: ILogger,
  ) {}

  async execute(input: UploadPostImageInput): Promise<UploadPostImageOutput> {
    await this.banRepository.assertCanWrite(input.userId);

    const fileExtension = MIME_TYPE_EXTENSION_MAP[input.file.mimeType] ?? 'jpg';
    const key = `post-images/${input.userId}/${randomUUID()}.${fileExtension}`;
    const altText = toAltText(input.file.originalName);

    let createdFile: File | null = null;

    try {
      const storedFile = await this.fileStorage.putFile({
        key,
        body: input.file.buffer,
        contentType: input.file.mimeType,
        cacheControl: 'public, max-age=31536000, immutable',
        contentDisposition: 'inline',
      });

      createdFile = await this.fileRepository.create({
        bucket: this.bucket,
        storageKey: key,
        publicUrl: storedFile.url,
        originalName: input.file.originalName,
        mimeType: input.file.mimeType,
        size: input.file.buffer.length,
        createdBy: input.userId,
      });

      return {
        url: storedFile.url,
        markdown: toInlineMarkdown(altText, storedFile.url),
        altText,
      };
    } catch (error) {
      await this.cleanupFailedUpload(createdFile, key);
      throw error;
    }
  }

  private async cleanupFailedUpload(createdFile: File | null, storageKey: string): Promise<void> {
    try {
      if (createdFile) {
        await this.fileRepository.softDelete(createdFile.id);
      }

      await this.fileStorage.deleteFile(storageKey);
    } catch (error) {
      this.logger.error('Failed to rollback composer image upload', {
        storageKey,
        createdFileId: createdFile?.id ?? null,
        error,
      });
    }
  }
}
