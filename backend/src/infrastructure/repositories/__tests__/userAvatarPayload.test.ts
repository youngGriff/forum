import { describe, expect, it } from 'vitest';
import { FileType } from '../../../domain/entities/File';
import { toUserAvatarPayload } from '../userAvatarPayload';

describe('toUserAvatarPayload', () => {
  it('returns null when file metadata is missing', () => {
    expect(toUserAvatarPayload(null, 'https://cdn.example.com/avatars/u1/original')).toBeNull();
    expect(toUserAvatarPayload(FileType.UserAvatar, null)).toBeNull();
  });

  it('builds user avatar variants for FileType.UserAvatar', () => {
    const payload = toUserAvatarPayload(
      FileType.UserAvatar,
      'https://cdn.example.com/avatars/user-1/original',
    );

    expect(payload).toEqual({
      fileType: FileType.UserAvatar,
      variants: {
        original: 'https://cdn.example.com/avatars/user-1/original',
        preview: 'https://cdn.example.com/avatars/user-1/preview',
        small: 'https://cdn.example.com/avatars/user-1/small',
      },
    });
  });

  it('returns only variants configured for a non-avatar file type', () => {
    const payload = toUserAvatarPayload(
      FileType.PostImageAttachment,
      'https://cdn.example.com/post-images/user-1/upload-1/original',
    );

    expect(payload).toEqual({
      fileType: FileType.PostImageAttachment,
      variants: {
        original: 'https://cdn.example.com/post-images/user-1/upload-1/original',
        preview: 'https://cdn.example.com/post-images/user-1/upload-1/preview',
      },
    });
  });

  it('falls back to original-only for unknown file types', () => {
    const payload = toUserAvatarPayload(999, 'https://cdn.example.com/files/abc/original');

    expect(payload).toEqual({
      fileType: 999,
      variants: {
        original: 'https://cdn.example.com/files/abc/original',
      },
    });
  });
});
