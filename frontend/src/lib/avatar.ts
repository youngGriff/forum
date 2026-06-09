import { AvatarPayload, AvatarVariant } from '../api/types';

export const getAvatarVariantUrl = (
  avatar: AvatarPayload | null | undefined,
  variant: AvatarVariant,
): string | null => {
  if (!avatar) {
    return null;
  }

  return avatar.variants[variant] ?? null;
};
