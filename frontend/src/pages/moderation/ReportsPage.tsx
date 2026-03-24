import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { dismissReport, getReports, resolveReport } from '../../api/moderation.api';
import { ReportStatus } from '../../api/types';
import { getCategories } from '../../api/threads.api';
import { ReportActionPanel } from '../../components/moderation/ReportActionPanel';
import { ReportStatusBadge } from '../../components/moderation/ReportStatusBadge';
import { Button } from '../../components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { normalizeApiError } from '../../lib/apiErrors';
import { authStore } from '../../store/authStore';

const statusOptions: ReportStatus[] = ['open', 'resolved', 'dismissed'];

const formatDateTime = (value: string) => new Date(value).toLocaleString();

export const ReportsPage = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const permissions = authStore((state) => state.permissions);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);

  const statusParam = (searchParams.get('status') as ReportStatus | null) ?? 'open';
  const status = statusOptions.includes(statusParam) ? statusParam : 'open';
  const page = Math.max(1, Number(searchParams.get('page') ?? 1));
  const categoryIdParam = searchParams.get('categoryId') ?? '';
  const selectedCategoryId = categoryIdParam || undefined;

  const { data, isLoading, error } = useQuery({
    queryKey: ['moderation', 'reports', status, selectedCategoryId ?? 'all', page],
    queryFn: () => getReports({ status, categoryId: selectedCategoryId, page }),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });

  const resolveMutation = useMutation({
    mutationFn: async (input: { reportId: string; note: string }) =>
      resolveReport(input.reportId, input.note),
    onSuccess: async () => {
      setActiveActionId(null);
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'reports'] });
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async (input: { reportId: string; note: string }) =>
      dismissReport(input.reportId, input.note),
    onSuccess: async () => {
      setActiveActionId(null);
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'reports'] });
    },
  });

  const availableCategories = useMemo(() => {
    const categories = categoriesData?.data ?? [];
    if (permissions.isAdmin) {
      return categories;
    }

    return categories.filter((category) =>
      permissions.moderatorCategoryIds.includes(category.id),
    );
  }, [categoriesData?.data, permissions]);

  const selectedCategory = availableCategories.find((category) => category.id === selectedCategoryId);
  const errorMessage = error ? normalizeApiError(error).message : null;
  const total = data?.meta.total ?? 0;
  const limit = data?.meta.limit ?? 20;
  const maxPage = Math.max(1, Math.ceil(total / limit));
  const hasOpenAction = activeActionId !== null;

  const updateSearch = (next: { status?: ReportStatus; categoryId?: string; page?: number }) => {
    const params = new URLSearchParams(searchParams);

    if (next.status !== undefined) {
      params.set('status', next.status);
    }
    if (next.page !== undefined) {
      params.set('page', String(next.page));
    }
    if (next.categoryId !== undefined) {
      if (next.categoryId) params.set('categoryId', next.categoryId);
      else params.delete('categoryId');
    }

    setSearchParams(params);
  };

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Moderation reports</h1>
          <p className="mt-2 max-w-2xl text-white/70">
            Review incoming reports, leave a moderator note, and keep a clean trail of what was
            handled and why.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-white/60">
            Status
            <div className="mt-2 flex flex-wrap gap-2">
              {statusOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => updateSearch({ status: option, page: 1 })}
                  className={
                    option === status
                      ? 'rounded-lg bg-cyan-300 px-3 py-2 text-sm font-medium text-[#071018]'
                      : 'rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 hover:bg-white/[0.06]'
                  }
                >
                  {option}
                </button>
              ))}
            </div>
          </label>

          <label className="text-sm text-white/60">
            Category
            <div className="mt-2">
              <Select
                value={selectedCategoryId ?? '__all__'}
                onValueChange={(value) =>
                  updateSearch({ categoryId: value === '__all__' ? '' : value, page: 1 })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All accessible categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All accessible categories</SelectItem>
                  {availableCategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </label>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-white/45">Queue</p>
          <p className="mt-3 text-2xl font-semibold text-white">{total}</p>
          <p className="mt-1 text-sm text-white/60">
            {selectedCategory ? `Filtered to ${selectedCategory.name}` : 'Across all accessible categories'}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-white/45">Current view</p>
          <p className="mt-3 text-2xl font-semibold capitalize text-white">{status}</p>
          <p className="mt-1 text-sm text-white/60">Use the filters to narrow the queue fast.</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-white/45">Action mode</p>
          <p className="mt-3 text-2xl font-semibold text-white">
            {hasOpenAction ? 'Reviewing' : 'Ready'}
          </p>
          <p className="mt-1 text-sm text-white/60">
            {hasOpenAction
              ? 'One report is expanded for a quick moderation decision.'
              : 'Open a report inline or jump into the full details page.'}
          </p>
        </div>
      </div>

      {isLoading ? <p className="mt-6 text-white/50">Loading...</p> : null}
      {errorMessage ? <p className="mt-6 text-sm text-red-400">{errorMessage}</p> : null}

      <div className="mt-6 space-y-4">
        {data?.data.length ? null : !isLoading ? (
          <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-5 text-sm text-white/60">
            No {status} reports{selectedCategory ? ` in ${selectedCategory.name}` : ''}.
          </p>
        ) : null}

        {data?.data.map((report) => {
          const isOpen = report.status === 'open';
          const isExpanded = activeActionId === report.id;

          return (
            <article
              key={report.id}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.18)]"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <ReportStatusBadge status={report.status} />
                    <span className="text-xs text-white/45">Reported {formatDateTime(report.createdAt)}</span>
                    <span className="text-xs text-white/35">#{report.id.slice(0, 8)}</span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-white/70">
                    <Link
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-white/80 transition hover:border-cyan-300/30 hover:text-cyan-100"
                      to={`/c/${report.category.slug}`}
                    >
                      {report.category.name}
                    </Link>
                    <Link
                      className="text-cyan-200/90 transition hover:text-cyan-100"
                      to={`/t/${report.thread.id}#post-${report.postId}`}
                    >
                      {report.thread.title}
                    </Link>
                  </div>

                  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-white/88">
                    {report.reason}
                  </p>

                  <div className="mt-4 grid gap-3 text-sm text-white/62 sm:grid-cols-2">
                    <div className="rounded-xl border border-white/8 bg-[#07131b]/55 p-3">
                      <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">Case data</p>
                      <p className="mt-2">Post: {report.postId}</p>
                      <p className="mt-1">Reporter: {report.reporterId}</p>
                    </div>
                    <div className="rounded-xl border border-white/8 bg-[#07131b]/55 p-3">
                      <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">Audit</p>
                      <p className="mt-2">
                        {isOpen
                          ? 'Waiting for moderator action.'
                          : `Handled by ${report.resolvedBy ?? 'moderator'}`}
                      </p>
                      <p className="mt-1">
                        Note: {report.resolveNote?.trim() ? report.resolveNote : 'No note left.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex w-full flex-col gap-2 lg:w-64">
                  <Link
                    to={`/moderation/reports/${report.id}`}
                    className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-center text-sm font-medium text-white/85 transition hover:bg-white/[0.06]"
                  >
                    Open details
                  </Link>

                  {isOpen ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setActiveActionId(isExpanded ? null : report.id)}
                    >
                      {isExpanded ? 'Close quick action' : 'Review inline'}
                    </Button>
                  ) : null}
                </div>
              </div>

              {isOpen && isExpanded ? (
                <div className="mt-4">
                  <ReportActionPanel
                    compact
                    isPending={resolveMutation.isPending || dismissMutation.isPending}
                    onResolve={(note) => resolveMutation.mutate({ reportId: report.id, note })}
                    onDismiss={(note) => dismissMutation.mutate({ reportId: report.id, note })}
                    onCancel={() => setActiveActionId(null)}
                  />
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      {data?.meta ? (
        <div className="mt-6 flex items-center justify-between">
          <Button
            type="button"
            variant="secondary"
            disabled={page <= 1}
            onClick={() => updateSearch({ page: Math.max(1, page - 1) })}
          >
            Prev
          </Button>
          <p className="text-sm text-white/60">
            Page {page} / {maxPage} · {total} total
          </p>
          <Button
            type="button"
            variant="secondary"
            disabled={page >= maxPage}
            onClick={() => updateSearch({ page: Math.min(maxPage, page + 1) })}
          >
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
};
