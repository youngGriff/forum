import { api } from './client';
import {
  Ban,
  ModerationAuditAction,
  ModerationAuditListResponse,
  ReportDetails,
  ReportListItem,
  ReportStatus,
  Role,
} from './types';

export const getModerationAudit = async (input?: {
  action?: ModerationAuditAction;
  categoryId?: string;
  reportId?: string;
  threadId?: string;
  targetUserId?: string;
  page?: number;
  limit?: number;
}) => {
  const { data } = await api.get<ModerationAuditListResponse>('moderation/audit', {
    params: {
      action: input?.action,
      categoryId: input?.categoryId,
      reportId: input?.reportId,
      threadId: input?.threadId,
      targetUserId: input?.targetUserId,
      page: input?.page ?? 1,
      limit: input?.limit ?? 20,
    },
  });
  return data;
};

export const getReports = async (input?: {
  status?: ReportStatus;
  categoryId?: string;
  page?: number;
}) => {
  const { data } = await api.get<{
    data: {
      items: ReportListItem[];
      pagination: {
        total: number;
        page: number;
        limit: number;
      };
    };
    meta: Record<string, never>;
  }>('moderation/reports', {
    params: {
      status: input?.status ?? 'open',
      categoryId: input?.categoryId,
      page: input?.page ?? 1,
      limit: 20,
    },
  });
  return data;
};

export const getReportDetails = async (reportId: string) => {
  const { data } = await api.get<{ data: ReportDetails }>(`moderation/reports/${reportId}`);
  return data;
};

export const resolveReport = async (reportId: string, note: string) => {
  const { data } = await api.post<{ data: { resolved: boolean } }>(
    `moderation/reports/${reportId}/resolve`,
    {
      note,
    },
  );
  return data;
};

export const dismissReport = async (reportId: string, note: string) => {
  const { data } = await api.post<{ data: { dismissed: boolean } }>(
    `moderation/reports/${reportId}/dismiss`,
    {
      note,
    },
  );
  return data;
};

export const addReportNote = async (reportId: string, note: string) => {
  const { data } = await api.post<{ data: { id: string } }>(`moderation/reports/${reportId}/notes`, {
    note,
  });
  return data;
};

export const banUser = async (
  userId: string,
  input: { reason: string; expiresAt: string | null },
) => {
  const { data } = await api.post<{ data: Ban }>(`moderation/users/${userId}/ban`, input);
  return data;
};

export const unbanUser = async (userId: string) => {
  const { data } = await api.post<{ data: { unbanned: boolean } }>(
    `moderation/users/${userId}/unban`,
  );
  return data;
};

export const getUserBans = async (userId: string) => {
  const { data } = await api.get<{ data: Ban[] }>(`moderation/users/${userId}/bans`);
  return data;
};

export const lockThread = async (threadId: string) => {
  const { data } = await api.patch<{ data: { locked: boolean } }>(
    `moderation/threads/${threadId}/lock`,
  );
  return data;
};

export const restorePost = async (postId: string) => {
  const { data } = await api.patch<{ data: { restored: boolean } }>(
    `moderation/posts/${postId}/restore`,
  );
  return data;
};

export const unlockThread = async (threadId: string) => {
  const { data } = await api.patch<{ data: { locked: boolean } }>(
    `moderation/threads/${threadId}/unlock`,
  );
  return data;
};

export const pinThread = async (threadId: string) => {
  const { data } = await api.patch<{ data: { pinned: boolean } }>(
    `moderation/threads/${threadId}/pin`,
  );
  return data;
};

export const unpinThread = async (threadId: string) => {
  const { data } = await api.patch<{ data: { pinned: boolean } }>(
    `moderation/threads/${threadId}/unpin`,
  );
  return data;
};

export const restoreThread = async (threadId: string) => {
  const { data } = await api.patch<{ data: { restored: boolean } }>(
    `moderation/threads/${threadId}/restore`,
  );
  return data;
};

export const assignRole = async (input: {
  userId: string;
  role: Role;
  categoryId?: string | null;
}) => {
  const { data } = await api.post<{ data: { id: string } }>('moderation/roles/assign', input);
  return data;
};

export const revokeRole = async (input: {
  userId: string;
  role: Role;
  categoryId?: string | null;
}) => {
  const { data } = await api.delete<{ data: { revoked: boolean } }>('moderation/roles/revoke', {
    data: input,
  });
  return data;
};
