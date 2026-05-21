import { FileType, FileVariantName } from '../../../domain/entities/File';

export type TransformRule = {
  variantName: FileVariantName;
  width: number;
  height: number;
  format: 'webp' | 'jpeg' | 'png';
};

export const transformConfig: Record<FileType, TransformRule[]> = {
  [FileType.UserAvatar]: [
    { variantName: FileVariantName.Preview, width: 256, height: 256, format: 'webp' },
    { variantName: FileVariantName.Small, width: 64, height: 64, format: 'webp' },
  ],
  [FileType.PostImageAttachment]: [
    { variantName: FileVariantName.Preview, width: 256, height: 256, format: 'webp' },
  ],
};
