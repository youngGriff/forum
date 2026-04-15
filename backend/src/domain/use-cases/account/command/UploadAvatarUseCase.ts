import { randomUUID } from 'node:crypto';
import { NotFoundError } from '../../../errors';
import { IUserRepository } from '../../../repositories/IUserRepository';
import { IFileStorage } from '../../../services/IFileStorage';
import { IFileRepository } from '../../../repositories/IFileRepository';
import { ILogger } from '../../../services/ILogger';
import type { File } from '../../../entities/File';

export type UploadAvatarInput = {
  userId: string;
  file: {
    buffer: Uint8Array;
    mimeType: string;
    originalName: string;
  };
};

export type UploadAvatarOutput = {
  avatarUrl: string;
};

export class UploadAvatarUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly fileStorage: IFileStorage,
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
    const fileExtension = input.file.mimeType.split('/')[1] || 'jpg';
    const key = `avatars/${user.id}/${randomUUID()}.${fileExtension}`;

    let createdFile: File | null = null;

    try {
      const storedFile = await this.fileStorage.putFile({
        key,
        body: input.file.buffer,
        contentType: input.file.mimeType,
        cacheControl: 'public, max-age=31104000, immutable',
      });

      const persistedFile = await this.fileRepository.create({
        bucket: this.bucket,
        storageKey: key,
        publicUrl: storedFile.url,
        originalName: input.file.originalName,
        mimeType: input.file.mimeType,
        size: input.file.buffer.length,
        createdBy: user.id,
      });
      createdFile = persistedFile;

      await this.userRepository.updateProfile(user.id, {
        avatarFileId: persistedFile.id,
      });

      if (previousAvatarFileId) {
        await this.cleanupPreviousAvatar(previousAvatarFileId);
      }

      return {
        avatarUrl: storedFile.url,
      };
    } catch (error) {
      await this.cleanupFailedUpload(createdFile, key);
      throw error;
    }
  }

  private async cleanupPreviousAvatar(fileId: string): Promise<void> {
    try {
      const previousFile = await this.fileRepository.findById(fileId);
      if (!previousFile) {
        return;
      }

      await this.fileRepository.softDelete(previousFile.id);
      await this.fileStorage.deleteFile(previousFile.storageKey);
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
}
