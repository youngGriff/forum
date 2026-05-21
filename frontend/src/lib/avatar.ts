export type AvatarVariant = 'original' | 'preview' | 'small';

const VARIANT_SEGMENT_PATTERN = /\/(original|preview|small)(?=([?#]|$))/;

export const getAvatarUrl = (
  avatarUrl: string | null | undefined,
  variant: AvatarVariant,
): string | null => {
  if (!avatarUrl) {
    return null;
  }

  if (avatarUrl.startsWith('blob:') || avatarUrl.startsWith('data:')) {
    return avatarUrl;
  }

  if (!VARIANT_SEGMENT_PATTERN.test(avatarUrl)) {
    return avatarUrl;
  }

  return avatarUrl.replace(VARIANT_SEGMENT_PATTERN, `/${variant}`);
};
