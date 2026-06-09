import { describe, expect, it, vi } from 'vitest';
import { FileType, FileVariantName } from '../../entities/File';
import { UploadPostImageUseCase } from '../posts/command/UploadPostImageUseCase';

describe('UploadPostImageUseCase', () => {
  it('returns markdown that renders preview image linking to original', async () => {
    const fileStorage = {
      putFile: vi.fn().mockImplementation(async (input: { key: string }) => ({
        key: input.key,
        url: `https://cdn.example.com/${input.key}`,
      })),
      putManyFiles: vi.fn().mockImplementation(async (inputs: { key: string }[]) =>
        inputs.map((input) => ({
          key: input.key,
          url: `https://cdn.example.com/${input.key}`,
        })),
      ),
      deleteFile: vi.fn(),
      getPublicUrl: vi.fn((key: string) => `https://cdn.example.com/${key}`),
    };

    const useCase = new UploadPostImageUseCase(
      { assertCanWrite: vi.fn().mockResolvedValue(undefined) } as any,
      fileStorage as any,
      {
        transform: vi.fn().mockResolvedValue({
          [FileVariantName.Preview]: {
            buffer: new Uint8Array([4, 5, 6]),
            contentType: 'image/webp',
          },
        }),
      } as any,
      {
        create: vi.fn().mockResolvedValue({
          id: 'file-1',
          bucket: 'bucket',
          storageKey: 'post-images/user-1/upload-1',
          publicUrl: 'https://cdn.example.com/post-images/user-1/upload-1/original',
          type: FileType.PostImageAttachment,
          originalName: 'hero-shot.png',
          mimeType: 'image/png',
          size: 3,
          createdBy: 'user-1',
          deletedAt: null,
          createdAt: new Date(),
        }),
        softDelete: vi.fn(),
      } as any,
      'bucket',
      { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() } as any,
    );

    const result = await useCase.execute({
      userId: 'user-1',
      file: {
        buffer: new Uint8Array([1, 2, 3]),
        mimeType: 'image/png',
        originalName: 'hero-shot.png',
      },
    });

    expect(result.url).toMatch(/\/original$/);
    expect(result.markdown).toMatch(
      /^\[!\[hero shot\]\(https:\/\/cdn\.example\.com\/post-images\/user-1\/.+\/preview\)\]\(https:\/\/cdn\.example\.com\/post-images\/user-1\/.+\/original\)$/,
    );
  });
});
