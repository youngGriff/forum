import { randomUUID } from 'node:crypto';
import { IBanRepository } from '../../../repositories/IBanRepository';
import { IFileRepository } from '../../../repositories/IFileRepository';
import { IFileStorage } from '../../../services/IFileStorage';
import { IFileTransformationService } from '../../../services/IFileTransformationService';
import { ILogger } from '../../../services/ILogger';
import { FileType, FileVariantName, type File } from '../../../entities/File';
import { getAvatarVariantPathFromOriginal } from '../../../utils/avatarPath';

const toAltText = (originalName: string) => {
  const withoutExtension = originalName.replace(/\.[^.]+$/, '');
  const normalized = withoutExtension.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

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
    private readonly fileTransformationService: IFileTransformationService,
    private readonly fileRepository: IFileRepository,
    private readonly bucket: string,
    private readonly logger: ILogger,
  ) {}

  async execute(input: UploadPostImageInput): Promise<UploadPostImageOutput> {
    await this.banRepository.assertCanWrite(input.userId);

    const uploadId = randomUUID();
    const storageBaseKey = `post-images/${input.userId}/${uploadId}`;
    const originalKey = `${storageBaseKey}/original`;
    const altText = toAltText(input.file.originalName);

    let createdFile: File | null = null;
    const uploadedVariantKeys: string[] = [];

    try {
      const storedFile = await this.fileStorage.putFile({
        key: originalKey,
        body: input.file.buffer,
        contentType: input.file.mimeType,
        cacheControl: 'public, max-age=31536000, immutable',
        contentDisposition: 'inline',
      });

      createdFile = await this.fileRepository.create({
        bucket: this.bucket,
        storageKey: storageBaseKey,
        publicUrl: storedFile.url,
        type: FileType.PostImageAttachment,
        originalName: input.file.originalName,
        mimeType: input.file.mimeType,
        size: input.file.buffer.length,
        createdBy: input.userId,
      });

      const transformedVariants = await this.fileTransformationService.transform({
        fileType: FileType.PostImageAttachment,
        sourceBuffer: input.file.buffer,
      });
      for (const [variantName, variantFile] of Object.entries(transformedVariants)) {
        if (!variantFile) {
          continue;
        }

        const variantKey = getAvatarVariantPathFromOriginal(
          originalKey,
          variantName as FileVariantName,
        );
        await this.fileStorage.putFile({
          key: variantKey,
          body: variantFile.buffer,
          contentType: variantFile.contentType,
          cacheControl: 'public, max-age=31536000, immutable',
          contentDisposition: 'inline',
        });
        uploadedVariantKeys.push(variantKey);
      }

      return {
        url: storedFile.url,
        markdown: toInlineMarkdown(altText, storedFile.url),
        altText,
      };
    } catch (error) {
      await this.cleanupVariantUploads(uploadedVariantKeys);
      await this.cleanupFailedUpload(createdFile, originalKey);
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

  private async cleanupVariantUploads(variantKeys: string[]): Promise<void> {
    if (variantKeys.length === 0) {
      return;
    }

    await Promise.allSettled(variantKeys.map((key) => this.fileStorage.deleteFile(key)));
  }
}
