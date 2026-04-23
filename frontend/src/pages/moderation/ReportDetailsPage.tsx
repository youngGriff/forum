import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  addReportNote,
  dismissReport,
  getModerationAudit,
  getReportDetails,
  restorePost,
  restoreThread,
  resolveReport,
} from '../../api/moderation.api';
import { ModerationAuditFeed } from '../../components/moderation/ModerationAuditFeed';
import { ReportActionPanel } from '../../components/moderation/ReportActionPanel';
import { ReportNotesPanel } from '../../components/moderation/ReportNotesPanel';
import { ReportStatusBadge } from '../../components/moderation/ReportStatusBadge';
import { Button } from '../../components/ui/button';
import { normalizeApiError } from '../../lib/apiErrors';
import { queryKeys } from '../../lib/queryKeys';

const formatDateTime = (value: string) => new Date(value).toLocaleString();

export const ReportDetailsPage = () => {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ['moderation', 'report', id],
    queryFn: () => getReportDetails(id ?? ''),
    enabled: Boolean(id),
  });
  const { data: auditData, isLoading: isAuditLoading } = useQuery({
    queryKey: queryKeys.moderation.audit('', '', id ?? '', '', '', 1, 10),
    queryFn: () => getModerationAudit({ reportId: id ?? '', page: 1, limit: 10 }),
    enabled: Boolean(id),
  });

  const resolveMutation = useMutation({
    mutationFn: async (input: { reportId: string; note: string }) =>
      resolveReport(input.reportId, input.note),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'reports'] });
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'report', id] });
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async (input: { reportId: string; note: string }) =>
      dismissReport(input.reportId, input.note),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'reports'] });
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'report', id] });
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: async (input: { reportId: string; note: string }) => addReportNote(input.reportId, input.note),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'report', id] });
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
    },
  });

  const restorePostMutation = useMutation({
    mutationFn: async (postId: string) => restorePost(postId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'report', id] });
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
      await queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const restoreThreadMutation = useMutation({
    mutationFn: async (threadId: string) => restoreThread(threadId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'report', id] });
      await queryClient.invalidateQueries({ queryKey: ['moderation', 'audit'] });
      await queryClient.invalidateQueries({ queryKey: ['threads'] });
      await queryClient.invalidateQueries({ queryKey: ['posts'] });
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
          <h1 className="text-2xl font-semibold">Report review</h1>
          <p className="mt-2 text-white/70">
            Follow the case context, leave a note, and keep the moderation trail readable.
          </p>
        </div>
        <Link className="text-sm text-white/60 hover:text-cyan-200" to="/moderation/reports">
          Back to queue
        </Link>
      </div>

      {isLoading ? <p className="mt-6 text-white/50">Loading...</p> : null}
      {errorMessage ? <p className="mt-6 text-sm text-red-400">{errorMessage}</p> : null}

      {details && report ? (
        <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_360px]">
          <div className="space-y-5">
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex flex-wrap items-center gap-2">
                <ReportStatusBadge status={report.status} />
                <span className="text-xs text-white/45">
                  Created {formatDateTime(report.createdAt)}
                </span>
                <span className="text-xs text-white/35">#{report.id}</span>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-white/8 bg-[#07131b]/55 p-4">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">Reporter</p>
                  <p className="mt-2 text-sm text-white/85">
                    {details.users.reporter?.username ?? report.reporterId}
                  </p>
                </div>
                <div className="rounded-xl border border-white/8 bg-[#07131b]/55 p-4">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">
                    Post author
                  </p>
                  <p className="mt-2 text-sm text-white/85">
                    {details.users.postAuthor?.username ?? details.post.authorId}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">Reason</p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/88">
                  {report.reason}
                </p>
              </div>

              {details.duplicates.length > 0 ? (
                <div className="mt-5 rounded-xl border border-amber-300/20 bg-amber-500/10 p-4">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-amber-100/80">
                    Possible duplicates
                  </p>
                  <div className="mt-3 space-y-3">
                    {details.duplicates.map((duplicate) => (
                      <div key={duplicate.id} className="rounded-lg border border-amber-200/10 bg-black/10 p-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-amber-100/70">
                          <ReportStatusBadge status={duplicate.status} />
                          <span>@{duplicate.reporter?.username ?? duplicate.reporterId}</span>
                          <span>{formatDateTime(duplicate.createdAt)}</span>
                          <Link className="text-cyan-200 hover:text-cyan-100" to={`/moderation/reports/${duplicate.id}`}>
                            Open
                          </Link>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-white/82">{duplicate.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {canAct ? (
                <div className="mt-5">
                  <ReportActionPanel
                    isPending={resolveMutation.isPending || dismissMutation.isPending}
                    onResolve={(note) => resolveMutation.mutate({ reportId: report.id, note })}
                    onDismiss={(note) => dismissMutation.mutate({ reportId: report.id, note })}
                  />
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-white/10 bg-[#07131b]/55 p-4">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">
                    Final note
                  </p>
                  <p className="mt-2 text-sm text-white/85">
                    {report.resolveNote?.trim() ? report.resolveNote : 'No moderator note left.'}
                  </p>
                  <p className="mt-3 text-xs text-white/55">
                    Handled by{' '}
                    {details.users.resolvedBy?.username ?? report.resolvedBy ?? 'moderator'}
                  </p>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-white">Context</h2>
                  <p className="mt-1 text-sm text-white/60">
                    Jump straight to the affected thread and post.
                  </p>
                </div>
                <Link
                  className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white/85 transition hover:bg-white/[0.06]"
                  to={`/t/${details.thread.id}#post-${details.post.id}`}
                >
                  Open thread
                </Link>
              </div>

              <div className="mt-4 grid gap-3 text-sm text-white/75 md:grid-cols-2">
                <div className="rounded-xl border border-white/8 bg-[#07131b]/55 p-4">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">Category</p>
                  <Link
                    className="mt-2 inline-block text-cyan-200/90 hover:text-cyan-100"
                    to={`/c/${details.category.slug}`}
                  >
                    {details.category.name}
                  </Link>
                </div>
                <div className="rounded-xl border border-white/8 bg-[#07131b]/55 p-4">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">Thread</p>
                  <Link
                    className="mt-2 inline-block text-cyan-200/90 hover:text-cyan-100"
                    to={`/t/${details.thread.id}`}
                  >
                    {details.thread.title}
                  </Link>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-white/8 bg-[#07131b]/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-white/40">
                    Reported post
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {details.thread.deletedAt ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={restoreThreadMutation.isPending}
                        onClick={() => restoreThreadMutation.mutate(details.thread.id)}
                      >
                        Restore thread
                      </Button>
                    ) : null}
                    {details.post.deletedAt ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={restorePostMutation.isPending || Boolean(details.thread.deletedAt)}
                        onClick={() => restorePostMutation.mutate(details.post.id)}
                      >
                        Restore post
                      </Button>
                    ) : null}
                  </div>
                </div>
                {details.thread.deletedAt || details.post.deletedAt ? (
                  <div className="mt-3 rounded-lg border border-amber-300/20 bg-amber-500/10 p-3 text-sm text-amber-100/85">
                    {details.thread.deletedAt ? (
                      <p>Thread was soft-deleted on {formatDateTime(details.thread.deletedAt)}.</p>
                    ) : null}
                    {details.post.deletedAt ? (
                      <p>
                        Post was soft-deleted on {formatDateTime(details.post.deletedAt)}
                        {details.post.deleteReason ? ` — ${details.post.deleteReason}` : '.'}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/88">
                  {details.post.content.length > 1200
                    ? `${details.post.content.slice(0, 1200)}…`
                    : details.post.content}
                </p>
              </div>

              <div className="mt-5">
                <ReportNotesPanel
                  notes={details.notes}
                  isPending={addNoteMutation.isPending}
                  onAddNote={(note) => addNoteMutation.mutate({ reportId: report.id, note })}
                />
              </div>
            </section>
          </div>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-white">Audit trail</h2>
                <Link
                  className="text-xs text-white/55 hover:text-cyan-200"
                  to={`/moderation/audit?reportId=${report.id}`}
                >
                  Open full log
                </Link>
              </div>
              <div className="mt-4">
                {isAuditLoading ? (
                  <p className="text-sm text-white/50">Loading audit events...</p>
                ) : (
                  <ModerationAuditFeed
                    logs={auditData?.data.items ?? []}
                    emptyMessage="No separate audit events recorded for this report yet."
                    compact
                  />
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <h2 className="text-lg font-semibold text-white">Checklist</h2>
              <ul className="mt-4 space-y-2 text-sm text-white/68">
                <li>Check whether the report reason matches the post content.</li>
                <li>Leave a note when action needs future context.</li>
                <li>Use the thread jump link before resolving edge cases.</li>
              </ul>
            </section>
          </aside>
        </div>
      ) : null}
    </div>
  );
};
