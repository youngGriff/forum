import { FileVariantName } from '../entities/File';

export type AvatarVariant = FileVariantName;

export const getAvatarBasePath = (userId: string): string => {
  return `avatars/${userId}`;
};

export const getAvatarUrl = (userId: string, variant: AvatarVariant): string => {
  return `${getAvatarBasePath(userId)}/${variant}`;
};

export const getAvatarVariantPathFromOriginal = (
  originalPath: string,
  variantName: FileVariantName,
): string => {
  const normalizedPath = originalPath.replace(/\/+$/, '');
  const slashIndex = normalizedPath.lastIndexOf('/');

  if (slashIndex === -1) {
    return `${normalizedPath}/${variantName}`;
  }

  const basePath = normalizedPath.slice(0, slashIndex);
  return `${basePath}/${variantName}`;
};
