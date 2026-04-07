import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  changePassword,
  getAccountSavedPosts,
  getAccountProfile,
  getAccountSubscriptions,
  updateAccountProfile,
  uploadAvatar,
} from '../api/auth.api';
import { authStore } from '../store/authStore';
import { normalizeApiError } from '../lib/apiErrors';
import { queryKeys } from '../lib/queryKeys';
import {
  accountProfileSettingsSchema,
  AccountProfileSettingsFormValues,
  changePasswordSchema,
  ChangePasswordFormValues,
} from '../schemas/authSchemas';
import { FormWrapper } from '../components/ui/form-wrapper/form-wrapper';
import { ValidationWrapper } from '../components/ui/validation-wrapper/validation-wrapper';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { unsavePost } from '../api/posts.api';

const SAVED_POSTS_FETCH_LIMIT = 100;
const ALL_SAVED_CATEGORIES = '__all_categories__';
const ALL_SAVED_THREADS = '__all_threads__';

const formatDate = (value: string | null) => {
  if (!value) {
    return 'Not set';
  }

  return new Date(value).toLocaleString();
};

export const AccountPage = () => {
  const queryClient = useQueryClient();
  const setAuth = authStore((state) => state.setAuth);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [savedPostsNotice, setSavedPostsNotice] = useState<string | null>(null);
  const [savedPostsSearch, setSavedPostsSearch] = useState('');
  const [selectedSavedCategoryId, setSelectedSavedCategoryId] = useState(ALL_SAVED_CATEGORIES);
  const [selectedSavedThreadId, setSelectedSavedThreadId] = useState(ALL_SAVED_THREADS);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [pendingAvatarPreviewUrl, setPendingAvatarPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.account.profile(),
    queryFn: getAccountProfile,
  });
  const {
    data: savedPostsData,
    isLoading: isLoadingSavedPosts,
    error: savedPostsError,
  } = useQuery({
    queryKey: queryKeys.account.savedPosts(SAVED_POSTS_FETCH_LIMIT),
    queryFn: () => getAccountSavedPosts(SAVED_POSTS_FETCH_LIMIT),
  });
  const {
    data: subscriptionsData,
    isLoading: isLoadingSubscriptions,
    error: subscriptionsError,
  } = useQuery({
    queryKey: queryKeys.account.subscriptions(30),
    queryFn: () => getAccountSubscriptions(30),
  });

  const profileForm = useForm<AccountProfileSettingsFormValues>({
    resolver: zodResolver(accountProfileSettingsSchema),
    defaultValues: {
      username: '',
    },
  });

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const profile = data?.data;
  const savedPosts = savedPostsData?.data ?? [];
  const subscriptions = subscriptionsData?.data ?? [];
  const watchedUsername = profileForm.watch('username');
  const displayedAvatarUrl = pendingAvatarPreviewUrl ?? profile?.user.avatarUrl ?? null;
  const trimmedUsername = watchedUsername.trim();
  const isUsernameDirty = profile ? trimmedUsername !== profile.user.username : false;
  const hasPendingAvatar = Boolean(pendingAvatarFile);
  const hasPendingProfileChanges = isUsernameDirty || hasPendingAvatar;

  const savedPostCategoryOptions = useMemo(() => {
    return Array.from(
      new Map(savedPosts.map((post) => [post.category.id, post.category])).values(),
    ).sort((left, right) => left.name.localeCompare(right.name));
  }, [savedPosts]);

  const savedPostThreadOptions = useMemo(() => {
    const scopedPosts =
      selectedSavedCategoryId === ALL_SAVED_CATEGORIES
        ? savedPosts
        : savedPosts.filter((post) => post.category.id === selectedSavedCategoryId);

    return Array.from(
      new Map(scopedPosts.map((post) => [post.thread.id, post.thread])).values(),
    ).sort((left, right) => left.title.localeCompare(right.title));
  }, [savedPosts, selectedSavedCategoryId]);

  const normalizedSavedPostsSearch = savedPostsSearch.trim().toLowerCase();

  const filteredSavedPosts = useMemo(() => {
    return savedPosts.filter((post) => {
      if (
        selectedSavedCategoryId !== ALL_SAVED_CATEGORIES &&
        post.category.id !== selectedSavedCategoryId
      ) {
        return false;
      }

      if (selectedSavedThreadId !== ALL_SAVED_THREADS && post.thread.id !== selectedSavedThreadId) {
        return false;
      }

      if (!normalizedSavedPostsSearch) {
        return true;
      }

      const haystack = [
        post.thread.title,
        post.category.name,
        post.author.username,
        post.excerpt,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalizedSavedPostsSearch);
    });
  }, [
    normalizedSavedPostsSearch,
    savedPosts,
    selectedSavedCategoryId,
    selectedSavedThreadId,
  ]);

  useEffect(() => {
    if (
      selectedSavedThreadId !== ALL_SAVED_THREADS &&
      !savedPostThreadOptions.some((thread) => thread.id === selectedSavedThreadId)
    ) {
      setSelectedSavedThreadId(ALL_SAVED_THREADS);
    }
  }, [savedPostThreadOptions, selectedSavedThreadId]);

  useEffect(() => {
    if (!profile) {
      return;
    }

    profileForm.reset({
      username: profile.user.username,
    });
  }, [profile, profileForm]);

  useEffect(() => {
    return () => {
      if (pendingAvatarPreviewUrl) {
        URL.revokeObjectURL(pendingAvatarPreviewUrl);
      }
    };
  }, [pendingAvatarPreviewUrl]);

  const saveProfileMutation = useMutation({
    mutationFn: async (values: AccountProfileSettingsFormValues) => {
      if (!profile) {
        throw new Error('Account profile is not loaded');
      }

      const nextUsername = values.username.trim();
      const usernameChanged = nextUsername !== profile.user.username;
      const avatarChanged = Boolean(pendingAvatarFile);

      if (avatarChanged) {
        await uploadAvatar(pendingAvatarFile as File);
      }

      if (usernameChanged) {
        await updateAccountProfile({
          username: nextUsername,
        });
      }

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
          avatarUrl: result.data.user.avatarUrl,
        },
        activeBan: result.data.activeBan,
        permissions: result.data.permissions,
      });
      queryClient.setQueryData(queryKeys.account.profile(), result);
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.profile() });
      setPendingAvatarFile(null);
      if (pendingAvatarPreviewUrl) {
        URL.revokeObjectURL(pendingAvatarPreviewUrl);
      }
      setPendingAvatarPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    onError: (err) => {
      setProfileSuccess(null);
      setProfileError(normalizeApiError(err).message);
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (values: ChangePasswordFormValues) =>
      changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => {
      setPasswordError(null);
      setPasswordSuccess('Password changed. Other sessions will be signed out on refresh.');
      passwordForm.reset();
    },
    onError: (err) => {
      setPasswordSuccess(null);
      setPasswordError(normalizeApiError(err).message);
    },
  });

  const unsavePostMutation = useMutation({
    mutationFn: (postId: string) => unsavePost(postId),
    onMutate: async (postId) => {
      setSavedPostsNotice(null);
      await queryClient.cancelQueries({ queryKey: queryKeys.account.savedPostsAll() });

      const previousEntries = queryClient.getQueriesData({
        queryKey: queryKeys.account.savedPostsAll(),
      });

      queryClient.setQueriesData({ queryKey: queryKeys.account.savedPostsAll() }, (current) => {
        if (
          !current ||
          typeof current !== 'object' ||
          !('data' in current) ||
          !Array.isArray((current as { data?: unknown }).data)
        ) {
          return current;
        }

        return {
          ...(current as { data: typeof savedPosts }),
          data: (current as { data: typeof savedPosts }).data.filter((post) => post.id !== postId),
        };
      });

      return { previousEntries };
    },
    onSuccess: () => {
      setSavedPostsNotice('Post removed from your saved shelf.');
    },
    onError: (err, _postId, context) => {
      setSavedPostsNotice(normalizeApiError(err).message);
      context?.previousEntries.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.savedPostsAll() });
      await queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const errorMessage = error ? normalizeApiError(error).message : null;
  const subscriptionsErrorMessage = subscriptionsError
    ? normalizeApiError(subscriptionsError).message
    : null;
  const savedPostsErrorMessage = savedPostsError ? normalizeApiError(savedPostsError).message : null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="rounded-3xl border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.15),_transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-6 shadow-[0_30px_90px_-45px_rgba(34,211,238,0.35)]">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/80">Account</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">Profile & access</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">
          Your private account summary, verification state, moderation access, and current forum
          restrictions in one place.
        </p>
      </div>

      {isLoading ? <p className="mt-6 text-white/55">Loading account...</p> : null}
      {errorMessage ? <p className="mt-6 text-sm text-red-400">{errorMessage}</p> : null}

      {profile ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-white/55">Username</p>
                  <h2 className="mt-1 text-2xl font-semibold text-white">
                    @{profile.user.username}
                  </h2>
                </div>
                <span
                  className={
                    profile.user.emailVerifiedAt
                      ? 'rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200'
                      : 'rounded-full border border-amber-300/20 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200'
                  }
                >
                  {profile.user.emailVerifiedAt ? 'Email verified' : 'Email not verified'}
                </span>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/8 bg-black/10 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-white/45">Email</p>
                  <p className="mt-2 break-all text-sm text-white/80">{profile.user.email}</p>
                  {!profile.user.emailVerifiedAt ? (
                    <Link
                      className="mt-3 inline-flex text-sm font-medium text-cyan-300 transition hover:text-cyan-200"
                      to={`/resend-verification?email=${encodeURIComponent(profile.user.email)}`}
                    >
                      Resend verification email
                    </Link>
                  ) : null}
                </div>
                <div className="rounded-xl border border-white/8 bg-black/10 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-white/45">Joined</p>
                  <p className="mt-2 text-sm text-white/80">{formatDate(profile.user.createdAt)}</p>
                </div>
                <div className="rounded-xl border border-white/8 bg-black/10 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-white/45">Verified at</p>
                  <p className="mt-2 text-sm text-white/80">
                    {formatDate(profile.user.emailVerifiedAt)}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">
                    Profile settings
                  </p>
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
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" y1="3" x2="12" y2="15" />
                    </svg>
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (pendingAvatarPreviewUrl) {
                          URL.revokeObjectURL(pendingAvatarPreviewUrl);
                        }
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
                  <p className="mt-1 text-sm text-white/60">
                    Choose a square image (JPG, PNG, WEBP, or GIF). Save profile to upload it.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={saveProfileMutation.isPending}
                    >
                      {hasPendingAvatar ? 'Choose another photo' : 'Choose photo'}
                    </Button>
                    {hasPendingAvatar ? (
                      <span className="rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-100">
                        Pending save
                      </span>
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
                      <Button type="submit" disabled={saveProfileMutation.isPending}>
                        Save profile
                      </Button>
                      {profileSuccess ? (
                        <p className="text-sm text-emerald-300">{profileSuccess}</p>
                      ) : null}
                    </div>
                  </div>
                  {profileError ? <p className="text-sm text-red-400">{profileError}</p> : null}
                </form>
              </FormWrapper>
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">Security</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">Change password</h2>
              <p className="mt-2 text-sm text-white/60">
                After a password change, refresh tokens are revoked for your account.
              </p>

              <FormWrapper form={passwordForm} scope="changePassword">
                <form
                  className="mt-6 space-y-4"
                  onSubmit={passwordForm.handleSubmit((values) => {
                    setPasswordError(null);
                    setPasswordSuccess(null);
                    changePasswordMutation.mutate(values);
                  })}
                >
                  <div>
                    <ValidationWrapper path="currentPassword">
                      <label className="text-sm text-white/75">Current password</label>
                      <Input
                        className="mt-1"
                        type="password"
                        autoComplete="current-password"
                        {...passwordForm.register('currentPassword')}
                      />
                    </ValidationWrapper>
                  </div>

                  <div>
                    <ValidationWrapper path="newPassword">
                      <label className="text-sm text-white/75">New password</label>
                      <Input
                        className="mt-1"
                        type="password"
                        autoComplete="new-password"
                        {...passwordForm.register('newPassword')}
                      />
                    </ValidationWrapper>
                  </div>

                  <div>
                    <ValidationWrapper path="confirmPassword">
                      <label className="text-sm text-white/75">Confirm new password</label>
                      <Input
                        className="mt-1"
                        type="password"
                        autoComplete="new-password"
                        {...passwordForm.register('confirmPassword')}
                      />
                    </ValidationWrapper>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button type="submit" disabled={changePasswordMutation.isPending}>
                      Update password
                    </Button>
                    {passwordSuccess ? (
                      <p className="text-sm text-emerald-300">{passwordSuccess}</p>
                    ) : null}
                  </div>
                  {passwordError ? <p className="text-sm text-red-400">{passwordError}</p> : null}
                </form>
              </FormWrapper>
            </section>
          </div>

          <div className="space-y-6">
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <p className="text-xs uppercase tracking-[0.18em] text-white/45">Permissions</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span
                  className={
                    profile.permissions.isAdmin
                      ? 'rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-100'
                      : 'rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70'
                  }
                >
                  {profile.permissions.isAdmin ? 'Admin' : 'Member'}
                </span>
                {profile.permissions.moderatorCategoryIds.length > 0 ? (
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70">
                    Moderator in {profile.permissions.moderatorCategoryIds.length} categories
                  </span>
                ) : null}
              </div>
              {profile.permissions.moderatorCategoryIds.length > 0 ? (
                <div className="mt-4 rounded-xl border border-white/8 bg-black/10 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-white/45">
                    Moderator category IDs
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {profile.permissions.moderatorCategoryIds.map((categoryId) => (
                      <code
                        key={categoryId}
                        className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-xs text-white/75"
                      >
                        {categoryId}
                      </code>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <p className="text-xs uppercase tracking-[0.18em] text-white/45">Write access</p>
              {profile.activeBan ? (
                <div className="mt-4 rounded-xl border border-red-300/20 bg-red-500/10 p-4">
                  <p className="text-sm font-medium text-red-200">Active ban</p>
                  <p className="mt-2 text-sm leading-6 text-red-100/85">
                    {profile.activeBan.reason}
                  </p>
                  <p className="mt-3 text-xs text-red-100/70">
                    Expires: {formatDate(profile.activeBan.expiresAt)}
                  </p>
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-emerald-300/20 bg-emerald-500/10 p-4">
                  <p className="text-sm font-medium text-emerald-200">No active restrictions</p>
                  <p className="mt-2 text-sm text-emerald-100/80">
                    You can currently create posts, threads, reports, and reactions.
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>
      ) : null}

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">Saved posts</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Your reading shelf</h2>
            <p className="mt-2 text-sm text-white/60">
              Keep the most useful replies close and jump back to them when you need context fast.
            </p>
          </div>
          {savedPosts.length > 0 ? (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70">
              {filteredSavedPosts.length}/{savedPosts.length} shown
            </span>
          ) : null}
        </div>

        {savedPosts.length > 0 ? (
          <div className="mt-6 grid gap-3 lg:grid-cols-[1.3fr_0.85fr_1fr_auto]">
            <Input
              value={savedPostsSearch}
              onChange={(event) => setSavedPostsSearch(event.target.value)}
              placeholder="Search by thread, category, author, or excerpt"
            />
            <Select
              value={selectedSavedCategoryId}
              onValueChange={(value) => {
                setSelectedSavedCategoryId(value);
                setSelectedSavedThreadId(ALL_SAVED_THREADS);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_SAVED_CATEGORIES}>All categories</SelectItem>
                {savedPostCategoryOptions.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={selectedSavedThreadId}
              onValueChange={setSelectedSavedThreadId}
              disabled={savedPostThreadOptions.length === 0}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    selectedSavedCategoryId === ALL_SAVED_CATEGORIES
                      ? 'All threads'
                      : 'Threads in category'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_SAVED_THREADS}>All threads</SelectItem>
                {savedPostThreadOptions.map((thread) => (
                  <SelectItem key={thread.id} value={thread.id}>
                    {thread.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSavedPostsSearch('');
                setSelectedSavedCategoryId(ALL_SAVED_CATEGORIES);
                setSelectedSavedThreadId(ALL_SAVED_THREADS);
              }}
              disabled={
                !savedPostsSearch &&
                selectedSavedCategoryId === ALL_SAVED_CATEGORIES &&
                selectedSavedThreadId === ALL_SAVED_THREADS
              }
            >
              Clear
            </Button>
          </div>
        ) : null}

        {isLoadingSavedPosts ? <p className="mt-6 text-white/55">Loading saved posts...</p> : null}
        {savedPostsErrorMessage ? (
          <p className="mt-6 text-sm text-red-400">{savedPostsErrorMessage}</p>
        ) : null}
        {savedPostsNotice ? (
          <p
            className={`mt-4 text-sm ${
              savedPostsNotice.includes('removed') ? 'text-emerald-300' : 'text-red-400'
            }`}
          >
            {savedPostsNotice}
          </p>
        ) : null}

        {filteredSavedPosts.length > 0 ? (
          <div className="mt-6 grid gap-3">
            {filteredSavedPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl border border-white/10 bg-black/10 p-4 transition hover:border-cyan-300/20 hover:bg-black/20"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-white/[0.05] px-2 py-1 text-[11px] text-white/65">
                        {post.category.name}
                      </span>
                      <span className="rounded-full bg-cyan-400/10 px-2 py-1 text-[11px] text-cyan-200">
                        Saved {formatDate(post.savedAt)}
                      </span>
                    </div>
                    <Link
                      to={`/t/${post.thread.id}#post-${post.id}`}
                      className="mt-3 block text-lg font-medium text-white transition hover:text-cyan-200"
                    >
                      {post.thread.title}
                    </Link>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => unsavePostMutation.mutate(post.id)}
                    disabled={unsavePostMutation.isPending}
                    title="Remove from saved posts"
                  >
                    Remove
                  </Button>
                </div>

                <Link to={`/t/${post.thread.id}#post-${post.id}`} className="block">
                  <p className="mt-3 text-sm leading-6 text-white/70">{post.excerpt}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-white/50">
                    <span>Author: @{post.author.username}</span>
                    <span>Posted: {formatDate(post.createdAt)}</span>
                    <span>Open saved reply</span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : savedPosts.length > 0 && !isLoadingSavedPosts ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
            <p className="text-sm text-white/70">No saved replies match the current filters.</p>
            <p className="mt-2 text-sm text-white/50">
              Try another search term, or clear the category and thread filters.
            </p>
          </div>
        ) : !isLoadingSavedPosts ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
            <p className="text-sm text-white/70">You have not saved any posts yet.</p>
            <p className="mt-2 text-sm text-white/50">
              Use the save button on any reply to keep it here for later.
            </p>
          </div>
        ) : null}
      </section>

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">
              Thread subscriptions
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Threads you follow</h2>
            <p className="mt-2 text-sm text-white/60">
              Quick jumps into the conversations you asked to keep an eye on.
            </p>
          </div>
          {subscriptions.length > 0 ? (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/70">
              {subscriptions.length} tracked
            </span>
          ) : null}
        </div>

        {isLoadingSubscriptions ? (
          <p className="mt-6 text-white/55">Loading subscriptions...</p>
        ) : null}
        {subscriptionsErrorMessage ? (
          <p className="mt-6 text-sm text-red-400">{subscriptionsErrorMessage}</p>
        ) : null}

        {subscriptions.length > 0 ? (
          <div className="mt-6 grid gap-3">
            {subscriptions.map((thread) => (
              <Link
                key={thread.id}
                to={`/t/${thread.id}`}
                className="rounded-2xl border border-white/10 bg-black/10 p-4 transition hover:border-cyan-300/20 hover:bg-black/20"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-white/[0.05] px-2 py-1 text-[11px] text-white/65">
                    {thread.category.name}
                  </span>
                  {thread.isPinned ? (
                    <span className="rounded-full bg-cyan-400/10 px-2 py-1 text-[11px] text-cyan-200">
                      Pinned
                    </span>
                  ) : null}
                  {thread.isLocked ? (
                    <span className="rounded-full bg-amber-400/10 px-2 py-1 text-[11px] text-amber-200">
                      Locked
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-3 text-lg font-medium text-white">{thread.title}</h3>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-white/50">
                  <span>Author: @{thread.author.username}</span>
                  <span>Views: {thread.viewCount}</span>
                  <span>Followed: {formatDate(thread.subscribedAt)}</span>
                  <span>Updated: {formatDate(thread.updatedAt)}</span>
                </div>
              </Link>
            ))}
          </div>
        ) : !isLoadingSubscriptions ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/10 p-5">
            <p className="text-sm text-white/70">You are not following any threads yet.</p>
            <p className="mt-2 text-sm text-white/50">
              Open a thread and use the follow button to keep it in your list.
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
};
