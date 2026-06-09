import { FileType, FileVariantName } from '../../domain/entities/File';
import type { UserAvatarPayload } from '../../domain/entities/User';

const AVATAR_VARIANTS_BY_FILE_TYPE: Record<number, FileVariantName[]> = {
  [FileType.UserAvatar]: [
    FileVariantName.Original,
    FileVariantName.Preview,
    FileVariantName.Small,
  ],
  [FileType.PostImageAttachment]: [FileVariantName.Original, FileVariantName.Preview],
};

const ORIGINAL_SEGMENT_PATTERN = /\/original(?=([?#]|$))/;

const toVariantUrl = (originalUrl: string, variant: FileVariantName): string => {
  if (variant === FileVariantName.Original) {
    return originalUrl;
  }

  if (ORIGINAL_SEGMENT_PATTERN.test(originalUrl)) {
    return originalUrl.replace(ORIGINAL_SEGMENT_PATTERN, `/${variant}`);
  }

  try {
    const url = new URL(originalUrl);
    const segments = url.pathname.split('/');
    if (segments.length > 1) {
      segments[segments.length - 1] = variant;
      url.pathname = segments.join('/');
    }
    return url.toString();
  } catch {
    return originalUrl;
  }
};

export const toUserAvatarPayload = (
  fileType: number | null,
  originalUrl: string | null,
): UserAvatarPayload | null => {
  if (!fileType || !originalUrl) {
    return null;
  }

  const variants = AVATAR_VARIANTS_BY_FILE_TYPE[fileType] ?? [FileVariantName.Original];
  const variantUrls = variants.reduce<Record<string, string>>((acc, variant) => {
    acc[variant] = toVariantUrl(originalUrl, variant);
    return acc;
  }, {});

  return {
    fileType,
    variants: variantUrls,
  };
};
