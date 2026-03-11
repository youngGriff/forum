import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { dismissReport, getReportDetails, resolveReport } from '../../api/moderation.api';
import { normalizeApiError } from '../../lib/apiErrors';

export const ReportDetailsPage = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['moderation', 'report', id],
    queryFn: () => getReportDetails(id ?? ''),
    enabled: Boolean(id),
  });

  const resolveMutation = useMutation({
    mutationFn: async (input: { reportId: string; note: string }) =>
      resolveReport(input.reportId, input.note),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'reports'] });
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'report', id] });
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async (input: { reportId: string; note: string }) =>
      dismissReport(input.reportId, input.note),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'reports'] });
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'report', id] });
    },
  });

  const errorMessage = error ? normalizeApiError(error).message : null;

  const details = data?.data;
  const report = details?.report;
  const canAct = report?.status === 'open';

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Report</h1>
          <p className="mt-2 text-white/70">{id}</p>
        </div>
        <Link className="text-sm text-white/60 hover:text-cyan-200" to="/moderation/reports">
          Back to list
        </Link>
      </div>

      {isLoading ? <p className="mt-6 text-white/50">Loading...</p> : null}
      {errorMessage ? <p className="mt-6 text-sm text-red-400">{errorMessage}</p> : null}

      {details && report ? (
        <div className="mt-6 space-y-4">
          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/[0.04] px-2 py-1 text-xs text-white/80">
                {report.status}
              </span>
              <span className="text-xs text-white/50">
                Created {new Date(report.createdAt).toLocaleString()}
              </span>
            </div>

            <p className="mt-4 whitespace-pre-wrap text-white/85">{report.reason}</p>

            <div className="mt-4 text-sm text-white/70">
              <p>
                Reporter:{' '}
                <span className="text-white/85">
                  {details.users.reporter?.username ?? report.reporterId}
                </span>
              </p>
              <p className="mt-1">
                Post author:{' '}
                <span className="text-white/85">
                  {details.users.postAuthor?.username ?? details.post.authorId}
                </span>
              </p>
            </div>

            {report.status !== 'open' ? (
              <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.02] p-3">
                <p className="text-sm text-white/70">
                  Handled by:{' '}
                  <span className="text-white/85">
                    {details.users.resolvedBy?.username ?? report.resolvedBy ?? '—'}
                  </span>
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-white/75">
                  Note: {report.resolveNote ?? '—'}
                </p>
              </div>
            ) : null}

            {canAct ? (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={resolveMutation.isPending || dismissMutation.isPending}
                  onClick={() => {
                    const note = prompt('Resolve note (optional)') ?? '';
                    resolveMutation.mutate({ reportId: report.id, note: note.trim() || 'Resolved' });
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
                    dismissMutation.mutate({ reportId: report.id, note: note.trim() || 'Dismissed' });
                  }}
                  className="rounded-lg border border-red-300/25 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-200 transition hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Dismiss
                </button>
              </div>
            ) : null}
          </section>

          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <h2 className="text-sm font-medium text-white/80">Context</h2>
            <div className="mt-3 text-sm text-white/70">
              <p>
                Category:{' '}
                <Link className="text-cyan-200/90 hover:text-cyan-200" to={`/c/${details.category.slug}`}>
                  {details.category.name}
                </Link>
              </p>
              <p className="mt-1">
                Thread:{' '}
                <Link className="text-cyan-200/90 hover:text-cyan-200" to={`/t/${details.thread.id}`}>
                  {details.thread.title}
                </Link>
              </p>
            </div>

            <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.02] p-3">
              <p className="text-xs text-white/50">Post content</p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-white/85">
                {details.post.content.length > 800
                  ? `${details.post.content.slice(0, 800)}…`
                  : details.post.content}
              </p>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
};

