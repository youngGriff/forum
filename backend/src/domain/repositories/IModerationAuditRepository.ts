import {
  ModerationAuditAction,
  ModerationAuditLog,
  ModerationAuditMetadata,
} from '../entities/ModerationAuditLog';
import { Pagination, PaginatedResult } from '../types/Pagination';

export type CreateModerationAuditLogDTO = {
  action: ModerationAuditAction;
  actorUserId: string;
  targetUserId?: string | null;
  categoryId?: string | null;
  threadId?: string | null;
  postId?: string | null;
  reportId?: string | null;
  metadata?: ModerationAuditMetadata;
};

export type ModerationAuditLogListItem = ModerationAuditLog & {
  category: { id: string; name: string; slug: string } | null;
  thread: { id: string; title: string } | null;
  report: { id: string } | null;
};

export type ModerationAuditLogFilters = {
  action?: ModerationAuditAction;
  categoryId?: string;
  reportId?: string;
  threadId?: string;
  targetUserId?: string;
  allowedCategoryIds?: string[] | null;
  pagination: Pagination;
};

export interface IModerationAuditRepository {
  create(dto: CreateModerationAuditLogDTO): Promise<ModerationAuditLog>;
  findMany(
    filters: ModerationAuditLogFilters,
  ): Promise<PaginatedResult<ModerationAuditLogListItem>>;
}
