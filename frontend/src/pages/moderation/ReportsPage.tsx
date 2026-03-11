import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dismissReport, getReports, resolveReport } from '../../api/moderation.api';
import { Link, useSearchParams } from 'react-router-dom';
import { normalizeApiError } from '../../lib/apiErrors';
import { ReportStatus } from '../../api/types';

export const ReportsPage = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const statusParam = (searchParams.get('status') as ReportStatus | null) ?? 'open';
  const status: ReportStatus =
    statusParam === 'open' || statusParam === 'resolved' || statusParam === 'dismissed'
      ? statusParam
      : 'open';
  const page = Math.max(1, Number(searchParams.get('page') ?? 1));

  const { data, isLoading, error } = useQuery({
    queryKey: ['moderation', 'reports', status, page],
    queryFn: () => getReports({ status, page }),
  });

  const resolveMutation = useMutation({
    mutationFn: async (input: { reportId: string; note: string }) => resolveReport(input.reportId, input.note),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'reports'] });
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async (input: { reportId: string; note: string }) => dismissReport(input.reportId, input.note),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'reports'] });
    },
  });

  const errorMessage = error ? normalizeApiError(error).message : null;
  const total = data?.meta.total ?? 0;
  const limit = data?.meta.limit ?? 20;
  const maxPage = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <h1 className="text-2xl font-semibold">Reports</h1>
      <p className="mt-2 text-white/70">Reports for categories you moderate.</p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(['open', 'resolved', 'dismissed'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSearchParams({ status: s, page: '1' })}
            className={
              s === status
                ? 'rounded-lg bg-cyan-300 px-3 py-2 text-sm font-medium text-[#071018]'
                : 'rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 hover:bg-white/[0.06]'
            }
          >
            {s}
          </button>
        ))}
      </div>

      {isLoading ? <p className="mt-6 text-white/50">Loading...</p> : null}
      {errorMessage ? <p className="mt-6 text-sm text-red-400">{errorMessage}</p> : null}

      <div className="mt-6 space-y-3">
        {data?.data.length ? null : !isLoading ? (
          <p className="text-sm text-white/60">No {status} reports.</p>
        ) : null}

        {data?.data.map((r) => (
          <article key={r.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm text-white/80">
                  <span className="text-white/50">Report</span> {r.id}{' '}
                  <span className="ml-2 rounded-full border border-white/15 bg-white/[0.04] px-2 py-0.5 text-xs text-white/70">
                    {r.status}
                  </span>
                </p>
                <p className="mt-2 text-sm text-white/70">
                  Category:{' '}
                  <Link className="text-cyan-200/90 hover:text-cyan-200" to={`/c/${r.category.slug}`}>
                    {r.category.name}
                  </Link>
                  {' · '}
                  Thread:{' '}
                  <Link className="text-cyan-200/90 hover:text-cyan-200" to={`/t/${r.thread.id}`}>
                    {r.thread.title}
                  </Link>
                </p>
                <p className="mt-2 whitespace-pre-wrap text-white/85">{r.reason}</p>
                <p className="mt-3 text-xs text-white/50">
                  Post: {r.postId} · Reporter: {r.reporterId} · {new Date(r.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/moderation/reports/${r.id}`}
                  className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/[0.06]"
                >
                  Details
                </Link>
                {r.status === 'open' ? (
                  <>
                    <button
                      type="button"
                      disabled={resolveMutation.isPending || dismissMutation.isPending}
                      onClick={() => {
                        const note = prompt('Resolve note (optional)') ?? '';
                        resolveMutation.mutate({ reportId: r.id, note: note.trim() || 'Resolved' });
                      }}
                      className="rounded-lg border border-emerald-300/20 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-200 transition hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      disabled={resolveMutation.isPending || dismissMutation.isPending}
                      onClick={() => {
                        const note = prompt('Dismiss note (optional)') ?? '';
                        dismissMutation.mutate({ reportId: r.id, note: note.trim() || 'Dismissed' });
                      }}
                      className="rounded-lg border border-red-300/25 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-200 transition hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Dismiss
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </div>

      {data?.meta ? (
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setSearchParams({ status, page: String(Math.max(1, page - 1)) })}
            className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Prev
          </button>
          <p className="text-sm text-white/60">
            Page {page} / {maxPage} · {total} total
          </p>
          <button
            type="button"
            disabled={page >= maxPage}
            onClick={() => setSearchParams({ status, page: String(Math.min(maxPage, page + 1)) })}
            className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
};
