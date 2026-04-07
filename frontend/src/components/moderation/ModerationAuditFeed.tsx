import { Link } from 'react-router-dom';
import { ModerationAuditLogItem } from '../../api/types';
import { cn } from '../../lib/utils';

type ModerationAuditFeedProps = {
  logs: ModerationAuditLogItem[];
  emptyMessage: string;
  compact?: boolean;
};

const formatDateTime = (value: string) => new Date(value).toLocaleString();

const getActorLabel = (log: ModerationAuditLogItem) =>
  log.actor?.username ?? log.actorUserId.slice(0, 8);

const getTargetLabel = (log: ModerationAuditLogItem) =>
  log.targetUser?.username ?? (log.targetUserId ? log.targetUserId.slice(0, 8) : 'user');

const getRoleLabel = (log: ModerationAuditLogItem) => {
  const role = log.metadata.role;
  return typeof role === 'string' ? role : null;
};

const getReason = (log: ModerationAuditLogItem) => {
  const reason = log.metadata.reason;
  return typeof reason === 'string' && reason.trim().length > 0 ? reason : null;
};

const getNote = (log: ModerationAuditLogItem) => {
  const note = log.metadata.note;
  return typeof note === 'string' && note.trim().length > 0 ? note : null;
};

const getNotePreview = (log: ModerationAuditLogItem) => {
  const notePreview = log.metadata.notePreview;
  return typeof notePreview === 'string' && notePreview.trim().length > 0 ? notePreview : null;
};

const getExpiresAt = (log: ModerationAuditLogItem) => {
  const expiresAt = log.metadata.expiresAt;
  return typeof expiresAt === 'string' ? expiresAt : null;
};

const getTitle = (log: ModerationAuditLogItem) => {
  const actor = getActorLabel(log);
  const target = getTargetLabel(log);
  const role = getRoleLabel(log);

  switch (log.action) {
    case 'thread_locked':
      return `${actor} locked a thread`;
    case 'thread_unlocked':
      return `${actor} unlocked a thread`;
    case 'thread_pinned':
      return `${actor} pinned a thread`;
    case 'thread_unpinned':
      return `${actor} unpinned a thread`;
    case 'user_banned':
      return `${actor} banned ${target}`;
    case 'user_unbanned':
      return `${actor} unbanned ${target}`;
    case 'role_assigned':
      return `${actor} assigned ${role ?? 'a role'} to ${target}`;
    case 'role_revoked':
      return `${actor} revoked ${role ?? 'a role'} from ${target}`;
    case 'report_resolved':
      return `${actor} resolved a report`;
    case 'report_dismissed':
      return `${actor} dismissed a report`;
    case 'report_note_added':
      return `${actor} added a report note`;
    case 'post_deleted':
      return `${actor} deleted a post`;
    case 'post_restored':
      return `${actor} restored a post`;
    case 'thread_deleted':
      return `${actor} deleted a thread`;
    case 'thread_restored':
      return `${actor} restored a thread`;
    default:
      return `${actor} took moderation action`;
  }
};

const AuditContextLinks = ({ log }: { log: ModerationAuditLogItem }) => {
  const contextItems = [
    log.category ? (
      <Link
        key="category"
        className="text-cyan-200/90 hover:text-cyan-100"
        to={`/c/${log.category.slug}`}
      >
        {log.category.name}
      </Link>
    ) : null,
    log.thread ? (
      <Link
        key="thread"
        className="text-cyan-200/90 hover:text-cyan-100"
        to={`/t/${log.thread.id}`}
      >
        {log.thread.title}
      </Link>
    ) : null,
    log.report ? (
      <Link
        key="report"
        className="text-cyan-200/90 hover:text-cyan-100"
        to={`/moderation/reports/${log.report.id}`}
      >
        Report #{log.report.id.slice(0, 8)}
      </Link>
    ) : null,
    log.postId && log.threadId ? (
      <Link
        key="post"
        className="text-cyan-200/90 hover:text-cyan-100"
        to={`/t/${log.threadId}#post-${log.postId}`}
      >
        Open post
      </Link>
    ) : null,
  ].filter(Boolean);

  if (contextItems.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-white/55">{contextItems}</div>
  );
};

const AuditMetadata = ({ log }: { log: ModerationAuditLogItem }) => {
  const reason = getReason(log);
  const note = getNote(log);
  const notePreview = getNotePreview(log);
  const role = getRoleLabel(log);
  const expiresAt = getExpiresAt(log);

  return (
    <>
      {role ? (
        <p className="mt-2 text-sm text-white/68">
          Role: <span className="text-white/82">{role}</span>
        </p>
      ) : null}
      {reason ? (
        <p className="mt-2 text-sm leading-6 text-white/68">
          Reason: <span className="text-white/82">{reason}</span>
        </p>
      ) : null}
      {note ? (
        <p className="mt-2 text-sm leading-6 text-white/68">
          Note: <span className="text-white/82">{note}</span>
        </p>
      ) : null}
      {!note && notePreview ? (
        <p className="mt-2 text-sm leading-6 text-white/68">
          Note: <span className="text-white/82">{notePreview}</span>
        </p>
      ) : null}
      {expiresAt ? (
        <p className="mt-2 text-sm text-white/68">
          Expires: <span className="text-white/82">{formatDateTime(expiresAt)}</span>
        </p>
      ) : null}
    </>
  );
};

export const ModerationAuditFeed = ({
  logs,
  emptyMessage,
  compact = false,
}: ModerationAuditFeedProps) => {
  if (logs.length === 0) {
    return <p className="text-sm text-white/55">{emptyMessage}</p>;
  }

  return (
    <div className={cn('space-y-4', compact && 'space-y-3')}>
      {logs.map((log, index) => (
        <div key={log.id} className="flex gap-3">
          <div className="flex w-5 flex-col items-center">
            <span className="mt-1 h-2.5 w-2.5 rounded-full bg-cyan-300" />
            {index < logs.length - 1 ? <span className="mt-2 h-full w-px bg-white/10" /> : null}
          </div>

          <div
            className={cn(
              'min-w-0 flex-1 rounded-xl border border-white/8 bg-[#07131b]/55 p-4',
              compact && 'p-3',
            )}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium text-white/88">{getTitle(log)}</p>
                <AuditContextLinks log={log} />
              </div>
              <p className="shrink-0 text-xs text-white/45">{formatDateTime(log.createdAt)}</p>
            </div>

            <AuditMetadata log={log} />
          </div>
        </div>
      ))}
    </div>
  );
};
