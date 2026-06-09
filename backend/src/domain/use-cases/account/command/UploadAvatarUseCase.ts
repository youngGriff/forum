import { NotFoundError } from '../../../errors';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IFileStorage } from '../../../services/IFileStorage';
import { IFileRepository } from '../../../repositories/IFileRepository';
import { IFileTransformationService } from '../../../services/IFileTransformationService';
import { ILogger } from '../../../services/ILogger';
import { FileType, FileVariantName, type File } from '../../../entities/File';
import { UserAvatarPayload } from '../../../entities/User';
import { getAvatarBasePath, getAvatarUrl, getAvatarVariantPathFromOriginal } from '../../../utils/avatarPath';

export type UploadAvatarInput = {
  userId: string;
  file: {
    buffer: Uint8Array;
    mimeType: string;
    originalName: string;
  };
};

export type UploadAvatarOutput = {
  avatar: UserAvatarPayload;
};

export class UploadAvatarUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly fileStorage: IFileStorage,
    private readonly fileTransformationService: IFileTransformationService,
    private readonly fileRepository: IFileRepository,
    private readonly bucket: string,
    private readonly logger: ILogger,
  ) {}

  async execute(input: UploadAvatarInput): Promise<UploadAvatarOutput> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const previousAvatarFileId = user.avatarFileId;
    const storageBaseKey = getAvatarBasePath(user.id);
    const originalKey = getAvatarUrl(user.id, FileVariantName.Original);

    let createdFile: File | null = null;
    const uploadedVariantKeys: string[] = [];

    try {
      const storedFile = await this.fileStorage.putFile({
        key: originalKey,
        body: input.file.buffer,
        contentType: input.file.mimeType,
        cacheControl: 'public, max-age=31104000, immutable',
      });

      createdFile = await this.fileRepository.create({
        bucket: this.bucket,
        storageKey: storageBaseKey,
        publicUrl: storedFile.url,
        type: FileType.UserAvatar,
        originalName: input.file.originalName,
        mimeType: input.file.mimeType,
        size: input.file.buffer.length,
        createdBy: user.id,
      });

      const transformedVariants = await this.fileTransformationService.transform({
        fileType: FileType.UserAvatar,
        sourceBuffer: input.file.buffer,
      });
      const variantUrls: Record<string, string> = {
        [FileVariantName.Original]: storedFile.url,
      };
      const variantUploads = Object.entries(transformedVariants).flatMap(
        ([variantName, variantFile]) => {
          if (!variantFile) {
            return [];
          }

          const variantKey = getAvatarVariantPathFromOriginal(
            originalKey,
            variantName as FileVariantName,
          );

          return [
            {
              variantName,
              key: variantKey,
              body: variantFile.buffer,
              contentType: variantFile.contentType,
            },
          ];
        },
      );
      if (variantUploads.length > 0) {
        const uploadedVariants = await this.fileStorage.putManyFiles(
          variantUploads.map((upload) => ({
            key: upload.key,
            body: upload.body,
            contentType: upload.contentType,
            cacheControl: 'public, max-age=31536000, immutable',
          })),
        );
        uploadedVariantKeys.push(...uploadedVariants.map((file) => file.key));
        for (const upload of variantUploads) {
          variantUrls[upload.variantName] = this.fileStorage.getPublicUrl(upload.key);
        }
      }

      await this.userRepository.updateProfile(user.id, {
        avatarFileId: createdFile.id,
      });

      if (previousAvatarFileId && previousAvatarFileId !== createdFile.id) {
        await this.cleanupPreviousAvatar(previousAvatarFileId, storageBaseKey);
      }

      return {
        avatar: {
          fileType: FileType.UserAvatar,
          variants: variantUrls,
        },
      };
    } catch (error) {
      await this.cleanupVariantUploads(uploadedVariantKeys);
      await this.cleanupFailedUpload(createdFile, originalKey);
      throw error;
    }
  }

  private async cleanupPreviousAvatar(fileId: string, currentStorageBaseKey: string): Promise<void> {
    try {
      const previousFile = await this.fileRepository.findById(fileId);
      if (!previousFile) {
        return;
      }

      await this.fileRepository.softDelete(previousFile.id);

      if (previousFile.storageKey !== currentStorageBaseKey) {
        await this.fileStorage.deleteFile(this.resolveOriginalObjectKey(previousFile.storageKey));
      }
    } catch (error) {
      this.logger.warn('Failed to delete previous avatar', {
        fileId,
        error,
      });
    }
  }

  private async cleanupFailedUpload(createdFile: File | null, storageKey: string): Promise<void> {
    try {
      if (createdFile) {
        await this.fileRepository.softDelete(createdFile.id);
      }
      await this.fileStorage.deleteFile(storageKey);
    } catch (error) {
      this.logger.error('Failed to rollback avatar upload', {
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

  private resolveOriginalObjectKey(storageKey: string): string {
    const normalized = storageKey.replace(/\/+$/, '');

    if (normalized.endsWith(`/${FileVariantName.Original}`)) {
      return normalized;
    }

    if (/\.[a-z0-9]+$/i.test(normalized)) {
      return normalized;
    }

    return `${normalized}/${FileVariantName.Original}`;
  }
}
