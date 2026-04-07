import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { getModerationAudit } from '../../api/moderation.api';
import { ModerationAuditAction } from '../../api/types';
import { getCategories } from '../../api/threads.api';
import { ModerationAuditFeed } from '../../components/moderation/ModerationAuditFeed';
import { Button } from '../../components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { normalizeApiError } from '../../lib/apiErrors';
import { queryKeys } from '../../lib/queryKeys';
import { authStore } from '../../store/authStore';
import { useIsAdmin } from '../../store/useIsAdmin';

const ACTION_OPTIONS: Array<{ value: ModerationAuditAction; label: string }> = [
  { value: 'thread_locked', label: 'Thread locked' },
  { value: 'thread_unlocked', label: 'Thread unlocked' },
  { value: 'thread_pinned', label: 'Thread pinned' },
  { value: 'thread_unpinned', label: 'Thread unpinned' },
  { value: 'user_banned', label: 'User banned' },
  { value: 'user_unbanned', label: 'User unbanned' },
  { value: 'role_assigned', label: 'Role assigned' },
  { value: 'role_revoked', label: 'Role revoked' },
  { value: 'report_resolved', label: 'Report resolved' },
  { value: 'report_dismissed', label: 'Report dismissed' },
  { value: 'report_note_added', label: 'Report note added' },
  { value: 'post_deleted', label: 'Post deleted' },
  { value: 'post_restored', label: 'Post restored' },
  { value: 'thread_deleted', label: 'Thread deleted' },
  { value: 'thread_restored', label: 'Thread restored' },
];

export const ModerationAuditPage = () => {
  const isAdmin = useIsAdmin();
  const moderatorCategoryIds = authStore((state) => state.permissions.moderatorCategoryIds);
  const [searchParams, setSearchParams] = useSearchParams();
  const action = (searchParams.get('action') ?? '') as ModerationAuditAction | '';
  const categoryId = searchParams.get('categoryId') ?? '';
  const reportId = searchParams.get('reportId') ?? '';
  const threadId = searchParams.get('threadId') ?? '';
  const targetUserId = searchParams.get('targetUserId') ?? '';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
  const limit = 20;

  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.moderation.audit(
      action,
      categoryId,
      reportId,
      threadId,
      targetUserId,
      page,
      limit,
    ),
    queryFn: () =>
      getModerationAudit({
        action: action || undefined,
        categoryId: categoryId || undefined,
        reportId: reportId || undefined,
        threadId: threadId || undefined,
        targetUserId: targetUserId || undefined,
        page,
        limit,
      }),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const categories = (categoriesData?.data ?? []).filter(
    (category) => isAdmin || moderatorCategoryIds.includes(category.id),
  );
  const errorMessage = error ? normalizeApiError(error).message : null;
  const totalPages = data?.meta.total
    ? Math.max(1, Math.ceil(data.meta.total / data.meta.limit))
    : 1;

  const updateFilters = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (!value) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }

    if (Object.keys(patch).some((key) => key !== 'page')) {
      next.set('page', '1');
    }

    setSearchParams(next);
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Moderation audit log</h1>
          <p className="mt-2 text-white/70">
            Review who locked, pinned, banned, deleted, or reassigned access across the forum.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs text-white/50">
          {reportId ? (
            <span className="rounded-full border border-white/10 px-3 py-1">
              Report #{reportId.slice(0, 8)}
            </span>
          ) : null}
          {threadId ? (
            <span className="rounded-full border border-white/10 px-3 py-1">
              Thread #{threadId.slice(0, 8)}
            </span>
          ) : null}
          {targetUserId ? (
            <span className="rounded-full border border-white/10 px-3 py-1">
              Target user #{targetUserId.slice(0, 8)}
            </span>
          ) : null}
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm text-white/70">
            Action
            <div className="mt-2">
              <Select
                value={action || '__all__'}
                onValueChange={(value) =>
                  updateFilters({ action: value === '__all__' ? null : value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All actions</SelectItem>
                  {ACTION_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </label>

          <label className="text-sm text-white/70">
            Category
            <div className="mt-2">
              <Select
                value={categoryId || '__all__'}
                onValueChange={(value) =>
                  updateFilters({ categoryId: value === '__all__' ? null : value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </label>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Latest activity</h2>
            <p className="mt-1 text-sm text-white/60">
              Newest actions first, scoped to the permissions of the current moderator.
            </p>
          </div>
          {data?.meta.total ? (
            <p className="text-sm text-white/50">
              {data.meta.total} event{data.meta.total === 1 ? '' : 's'}
            </p>
          ) : null}
        </div>

        {isLoading ? <p className="mt-4 text-sm text-white/50">Loading audit log...</p> : null}
        {errorMessage ? <p className="mt-4 text-sm text-red-400">{errorMessage}</p> : null}
        {data ? (
          <div className="mt-5">
            <ModerationAuditFeed
              logs={data.data}
              emptyMessage="No audit events match the current filters."
            />
          </div>
        ) : null}

        {data && totalPages > 1 ? (
          <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
            <Button
              type="button"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => updateFilters({ page: String(page - 1) })}
            >
              Previous
            </Button>
            <p className="text-sm text-white/55">
              Page {data.meta.page} of {totalPages}
            </p>
            <Button
              type="button"
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => updateFilters({ page: String(page + 1) })}
            >
              Next
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
};
