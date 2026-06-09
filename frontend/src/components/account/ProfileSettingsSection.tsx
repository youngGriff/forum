import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { getAccountProfile, updateAccountProfile, uploadAvatar } from '../../api/auth.api';
import { authStore } from '../../store/authStore';
import { normalizeApiError } from '../../lib/apiErrors';
import { getAvatarVariantUrl } from '../../lib/avatar';
import { queryKeys } from '../../lib/queryKeys';
import { accountProfileSettingsSchema, AccountProfileSettingsFormValues } from '../../schemas/authSchemas';
import { FormWrapper } from '../ui/form-wrapper/form-wrapper';
import { ValidationWrapper } from '../ui/validation-wrapper/validation-wrapper';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

export const ProfileSettingsSection = ({ profile }: { profile: any }) => {
  const queryClient = useQueryClient();
  const setAuth = authStore((state) => state.setAuth);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [pendingAvatarPreviewUrl, setPendingAvatarPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const profileForm = useForm<AccountProfileSettingsFormValues>({
    resolver: zodResolver(accountProfileSettingsSchema),
    defaultValues: {
      username: profile?.user.username ?? '',
    },
  });

  const watchedUsername = profileForm.watch('username');
  const displayedAvatarUrl =
    pendingAvatarPreviewUrl ??
    getAvatarVariantUrl(profile?.user.avatar, 'preview') ??
    getAvatarVariantUrl(profile?.user.avatar, 'original');
  const trimmedUsername = watchedUsername.trim();
  const isUsernameDirty = profile ? trimmedUsername !== profile.user.username : false;
  const hasPendingAvatar = Boolean(pendingAvatarFile);
  const hasPendingProfileChanges = isUsernameDirty || hasPendingAvatar;

  useEffect(() => {
    if (!profile) return;
    profileForm.reset({ username: profile.user.username });
  }, [profile, profileForm]);

  useEffect(() => {
    return () => {
      if (pendingAvatarPreviewUrl) URL.revokeObjectURL(pendingAvatarPreviewUrl);
    };
  }, [pendingAvatarPreviewUrl]);

  const saveProfileMutation = useMutation({
    mutationFn: async (values: AccountProfileSettingsFormValues) => {
      if (!profile) throw new Error('Account profile is not loaded');

      const nextUsername = values.username.trim();
      const usernameChanged = nextUsername !== profile.user.username;
      const avatarChanged = Boolean(pendingAvatarFile);

      if (avatarChanged) await uploadAvatar(pendingAvatarFile as File);
      if (usernameChanged) await updateAccountProfile({ username: nextUsername });

      return getAccountProfile();
    },
    onSuccess: async (result, values) => {
      setProfileError(null);
      const nextUsername = values.username.trim();
      const usernameChanged = profile ? nextUsername !== profile.user.username : false;
      const avatarChanged = hasPendingAvatar;
      const successMessage =
        usernameChanged && avatarChanged
          ? 'Profile and photo updated.'
          : avatarChanged
            ? 'Profile photo updated.'
            : 'Profile updated.';

      setProfileSuccess(successMessage);
      setAuth({
        user: {
          id: result.data.user.id,
          username: result.data.user.username,
          avatar: result.data.user.avatar,
        },
        activeBan: result.data.activeBan,
        permissions: result.data.permissions,
      });
      queryClient.setQueryData(queryKeys.account.profile(), result);
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.profile() });
      setPendingAvatarFile(null);
      if (pendingAvatarPreviewUrl) URL.revokeObjectURL(pendingAvatarPreviewUrl);
      setPendingAvatarPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    onError: (err) => {
      setProfileSuccess(null);
      setProfileError(normalizeApiError(err).message);
    },
  });

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">Profile settings</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Public identity</h2>
        </div>
      </div>

      <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative group">
          <div className="h-24 w-24 overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl transition group-hover:border-cyan-300/30">
            {displayedAvatarUrl ? (
              <img
                src={displayedAvatarUrl}
                alt={profile.user.username}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-cyan-400/10 text-2xl font-bold text-cyan-300">
                {profile.user.username[0].toUpperCase()}
              </div>
            )}
            {saveProfileMutation.isPending && hasPendingAvatar ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[2px]">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-300 border-t-transparent" />
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-white shadow-xl backdrop-blur-md transition hover:bg-white/20 active:scale-95"
            title="Upload new avatar"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                if (pendingAvatarPreviewUrl) URL.revokeObjectURL(pendingAvatarPreviewUrl);
                setPendingAvatarFile(file);
                setPendingAvatarPreviewUrl(URL.createObjectURL(file));
                setProfileError(null);
                setProfileSuccess('New photo selected. Save profile to apply it.');
              }
              e.target.value = '';
            }}
          />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-medium text-white">Profile picture</h3>
          <p className="mt-1 text-sm text-white/60">Choose a square image (JPG, PNG, WEBP, or GIF). Save profile to upload it.</p>
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} disabled={saveProfileMutation.isPending}>
              {hasPendingAvatar ? 'Choose another photo' : 'Choose photo'}
            </Button>
            {hasPendingAvatar ? (
              <span className="rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-100">Pending save</span>
            ) : null}
          </div>
        </div>
      </div>

      <FormWrapper form={profileForm} scope="accountProfile">
        <form
          className="mt-6 space-y-4"
          onSubmit={profileForm.handleSubmit((values) => {
            setProfileError(null);
            setProfileSuccess(null);
            if (!hasPendingProfileChanges) {
              setProfileSuccess('No changes to save.');
              return;
            }
            saveProfileMutation.mutate(values);
          })}
        >
          <div>
            <ValidationWrapper path="username">
              <label className="text-sm text-white/75">Username</label>
              <Input className="mt-1" {...profileForm.register('username')} />
            </ValidationWrapper>
          </div>

          <div>
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={saveProfileMutation.isPending}>Save profile</Button>
              {profileSuccess ? <p className="text-sm text-emerald-300">{profileSuccess}</p> : null}
            </div>
          </div>
          {profileError ? <p className="text-sm text-red-400">{profileError}</p> : null}
        </form>
      </FormWrapper>
    </section>
  );
};
