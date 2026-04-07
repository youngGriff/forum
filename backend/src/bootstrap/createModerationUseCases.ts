import { Infrastructure } from './createInfrastructure';
import { GetReportsUseCase } from '../domain/use-cases/reports/GetReportsUseCase';
import { GetReportDetailsUseCase } from '../domain/use-cases/reports/GetReportDetailsUseCase';
import { ResolveReportUseCase } from '../domain/use-cases/reports/ResolveReportUseCase';
import { DismissReportUseCase } from '../domain/use-cases/reports/DismissReportUseCase';
import { AddReportNoteUseCase } from '../domain/use-cases/reports/AddReportNoteUseCase';
import { BanUserUseCase } from '../domain/use-cases/moderation/BanUserUseCase';
import { UnbanUserUseCase } from '../domain/use-cases/moderation/UnbanUserUseCase';
import { GetUserBansUseCase } from '../domain/use-cases/moderation/GetUserBansUseCase';
import { LockThreadUseCase } from '../domain/use-cases/threads/LockThreadUseCase';
import { UnlockThreadUseCase } from '../domain/use-cases/threads/UnlockThreadUseCase';
import { PinThreadUseCase } from '../domain/use-cases/threads/PinThreadUseCase';
import { UnpinThreadUseCase } from '../domain/use-cases/threads/UnpinThreadUseCase';
import { RestoreThreadUseCase } from '../domain/use-cases/threads/RestoreThreadUseCase';
import { RestorePostUseCase } from '../domain/use-cases/posts/RestorePostUseCase';
import { AssignRoleUseCase } from '../domain/use-cases/roles/AssignRoleUseCase';
import { RevokeRoleUseCase } from '../domain/use-cases/roles/RevokeRoleUseCase';
import { GetModerationAuditLogsUseCase } from '../domain/use-cases/moderation/GetModerationAuditLogsUseCase';

export const createModerationUseCases = (infra: Infrastructure) => {
  const {
    repositories: {
      reportRepository,
      userRepository,
      userRoleRepository,
      banRepository,
      refreshTokenRepository,
      threadRepository,
      postRepository,
      moderationAuditRepository,
    },
    services: { permissionService, notificationService },
  } = infra;

  const getReportsUseCase = new GetReportsUseCase(
    reportRepository,
    userRoleRepository,
    permissionService,
  );
  const getReportDetailsUseCase = new GetReportDetailsUseCase(
    reportRepository,
    userRepository,
    userRoleRepository,
    permissionService,
  );
  const resolveReportUseCase = new ResolveReportUseCase(
    reportRepository,
    userRoleRepository,
    permissionService,
    moderationAuditRepository,
    notificationService,
  );
  const dismissReportUseCase = new DismissReportUseCase(
    reportRepository,
    userRoleRepository,
    permissionService,
    moderationAuditRepository,
    notificationService,
  );
  const addReportNoteUseCase = new AddReportNoteUseCase(
    reportRepository,
    userRoleRepository,
    permissionService,
    moderationAuditRepository,
  );

  const banUserUseCase = new BanUserUseCase(
    userRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    refreshTokenRepository,
    moderationAuditRepository,
    notificationService,
  );
  const unbanUserUseCase = new UnbanUserUseCase(
    banRepository,
    userRoleRepository,
    permissionService,
    moderationAuditRepository,
    notificationService,
  );
  const getUserBansUseCase = new GetUserBansUseCase(
    banRepository,
    userRoleRepository,
    permissionService,
  );

  const lockThreadUseCase = new LockThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    moderationAuditRepository,
    notificationService,
  );
  const unlockThreadUseCase = new UnlockThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    moderationAuditRepository,
  );
  const pinThreadUseCase = new PinThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    moderationAuditRepository,
  );
  const unpinThreadUseCase = new UnpinThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    moderationAuditRepository,
  );
  const restoreThreadUseCase = new RestoreThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    moderationAuditRepository,
  );
  const restorePostUseCase = new RestorePostUseCase(
    postRepository,
    threadRepository,
    userRoleRepository,
    permissionService,
    moderationAuditRepository,
  );

  const assignRoleUseCase = new AssignRoleUseCase(
    userRepository,
    userRoleRepository,
    permissionService,
    moderationAuditRepository,
  );
  const revokeRoleUseCase = new RevokeRoleUseCase(
    userRoleRepository,
    permissionService,
    moderationAuditRepository,
  );
  const getModerationAuditLogsUseCase = new GetModerationAuditLogsUseCase(
    moderationAuditRepository,
    userRepository,
    userRoleRepository,
    permissionService,
  );

  return {
    getReportsUseCase,
    getReportDetailsUseCase,
    resolveReportUseCase,
    dismissReportUseCase,
    addReportNoteUseCase,
    banUserUseCase,
    unbanUserUseCase,
    getUserBansUseCase,
    lockThreadUseCase,
    unlockThreadUseCase,
    pinThreadUseCase,
    unpinThreadUseCase,
    restoreThreadUseCase,
    restorePostUseCase,
    assignRoleUseCase,
    revokeRoleUseCase,
    getModerationAuditLogsUseCase,
  };
};

export type ModerationUseCases = ReturnType<typeof createModerationUseCases>;
