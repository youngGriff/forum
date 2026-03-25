import { randomUUID } from 'node:crypto';
import { ApplicationError } from '../../ApplicationError.js';
import { NotFoundError, ValidationError } from '../../errors.js';
import { IUserRepository } from '../../repositories/IUserRepository.js';
import { IFileStorage } from '../../services/IFileStorage.js';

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

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export class UploadAvatarUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly fileStorage: IFileStorage,
        private readonly bucket: string,
        private readonly publicBaseUrl: string,
    ) { }

    async execute(input: UploadAvatarInput): Promise<UploadAvatarOutput> {
        const user = await this.userRepository.findById(input.userId);
        if (!user) {
            throw new NotFoundError('User not found');
        }

        // 1. Validation
        if (!ALLOWED_MIME_TYPES.includes(input.file.mimeType)) {
            throw new ValidationError(
                ApplicationError.VALIDATION_ERROR,
                `Invalid file type. Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}`,
            );
        }

        if (input.file.buffer.length > MAX_FILE_SIZE) {
            throw new ValidationError(
                ApplicationError.VALIDATION_ERROR,
                'File is too large. Max size is 5MB',
            );
        }

        // 2. Delete old avatar if it exists in our storage
        if (user.avatarUrl && user.avatarUrl.startsWith(this.publicBaseUrl)) {
            try {
                const urlObj = new URL(user.avatarUrl);
                // The key is everything after publicBaseUrl (and possibly bucket if forcePathStyle is true)
                // S3CompatibleFileStorage.getPublicUrl generates: base/bucket/key (path style) or base/key (virtual host style)
                // Since we know our publicBaseUrl, we can extract the key.
                // For simplicity, let's assume the key is the path suffix.

                // If path style: /bucket/avatars/user/uuid
                // If virtual host: /avatars/user/uuid
                let key = urlObj.pathname;
                if (key.startsWith(`/${this.bucket}/`)) {
                    key = key.replace(`/${this.bucket}/`, '');
                } else if (key.startsWith('/')) {
                    key = key.substring(1);
                }

                await this.fileStorage.deleteFile(key);
            } catch (error) {
                // Log error but don't fail upload if old file deletion fails
                console.error('Failed to delete old avatar:', error);
            }
        }

        // 3. Upload new avatar
        const fileExtension = input.file.mimeType.split('/')[1] || 'jpg';
        const key = `avatars/${user.id}/${randomUUID()}.${fileExtension}`;

        const storedFile = await this.fileStorage.putFile({
            key,
            body: input.file.buffer,
            contentType: input.file.mimeType,
            cacheControl: 'public, max-age=31104000, immutable',
        });

        // 4. Update user profile
        await this.userRepository.updateProfile(user.id, {
            avatarUrl: storedFile.url,
        });

        return {
            avatarUrl: storedFile.url,
        };
    }
}
