export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export type Report = {
  id: string;
  reporterId: string;
  postId: string;
  reason: string;
  status: ReportStatus;
  resolvedBy: string | null;
  resolveNote: string | null;
  createdAt: Date;
};
