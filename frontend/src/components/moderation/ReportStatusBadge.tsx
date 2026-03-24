import { ReportStatus } from '../../api/types';

const toneByStatus: Record<ReportStatus, string> = {
  open: 'border-amber-300/25 bg-amber-500/10 text-amber-100',
  resolved: 'border-emerald-300/25 bg-emerald-500/10 text-emerald-100',
  dismissed: 'border-rose-300/25 bg-rose-500/10 text-rose-100',
};

const labelByStatus: Record<ReportStatus, string> = {
  open: 'Open',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
};

type ReportStatusBadgeProps = {
  status: ReportStatus;
};

export const ReportStatusBadge = ({ status }: ReportStatusBadgeProps) => (
  <span
    className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${toneByStatus[status]}`}
  >
    {labelByStatus[status]}
  </span>
);
