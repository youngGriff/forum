import { ForbiddenError, NotFoundError } from '../../../errors';
import { IModerationAuditRepository } from '../../../repositories/IModerationAuditRepository';
import { IReportRepository } from '../../../repositories/IReportRepository';
import { IUserRoleRepository } from '../../../repositories/IUserRoleRepository';
import { IPermissionService } from '../../../services/IPermissionService';

export type AddReportNoteInput = {
  requesterId: string;
  reportId: string;
  note: string;
};

export class AddReportNoteUseCase {
  constructor(
    private readonly reportRepository: IReportRepository,
    private readonly userRoleRepository: IUserRoleRepository,
    private readonly permissionService: IPermissionService,
    private readonly moderationAuditRepository: IModerationAuditRepository,
  ) {}

  async execute(input: AddReportNoteInput) {
    const reportWithCategory = await this.reportRepository.findByIdWithCategoryId(input.reportId);
    if (!reportWithCategory) {
      throw new NotFoundError('Report not found');
    }

    const roles = await this.userRoleRepository.findByUserId(input.requesterId);
    if (!this.permissionService.isModeratorOf(roles, reportWithCategory.categoryId)) {
      throw new ForbiddenError('Not allowed');
    }

    const note = await this.reportRepository.addNote(
      input.reportId,
      input.requesterId,
      input.note.trim(),
    );

    await this.moderationAuditRepository.create({
      action: 'report_note_added',
      actorUserId: input.requesterId,
      categoryId: reportWithCategory.categoryId,
      reportId: input.reportId,
      postId: reportWithCategory.report.postId,
      metadata: {
        notePreview: input.note.trim().slice(0, 160),
      },
    });

    return note;
  }
}
