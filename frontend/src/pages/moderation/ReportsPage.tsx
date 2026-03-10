import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dismissReport, getReports, resolveReport } from '../../api/moderation.api';
import { normalizeApiError } from '../../lib/apiErrors';

export const ReportsPage = () => {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['moderation', 'reports', 'open', 1],
    queryFn: () => getReports({ status: 'open', page: 1 }),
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

  return (
    <div>
      <h1 className="text-2xl font-semibold">Reports</h1>
      <p className="mt-2 text-white/70">Open reports. (MVP: admin-only)</p>

      {isLoading ? <p className="mt-6 text-white/50">Loading...</p> : null}
      {errorMessage ? <p className="mt-6 text-sm text-red-400">{errorMessage}</p> : null}

      <div className="mt-6 space-y-3">
        {data?.data.length ? null : !isLoading ? (
          <p className="text-sm text-white/60">No open reports.</p>
        ) : null}

        {data?.data.map((r) => (
          <article key={r.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm text-white/80">
                  <span className="text-white/50">Report</span> {r.id}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-white/85">{r.reason}</p>
                <p className="mt-3 text-xs text-white/50">
                  Post: {r.postId} · Reporter: {r.reporterId} · {new Date(r.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-2">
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
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
