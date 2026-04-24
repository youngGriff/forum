import { Infrastructure } from './createInfrastructure';
import { GetReportsUseCase } from '../domain/use-cases/reports';
import { GetReportDetailsUseCase } from '../domain/use-cases/reports';
import { ResolveReportUseCase } from '../domain/use-cases/reports';
import { DismissReportUseCase } from '../domain/use-cases/reports';
import { AddReportNoteUseCase } from '../domain/use-cases/reports';
import { BanUserUseCase } from '../domain/use-cases/moderation';
import { UnbanUserUseCase } from '../domain/use-cases/moderation';
import { GetUserBansUseCase } from '../domain/use-cases/moderation';
import { LockThreadUseCase } from '../domain/use-cases/threads';
import { UnlockThreadUseCase } from '../domain/use-cases/threads';
import { PinThreadUseCase } from '../domain/use-cases/threads';
import { UnpinThreadUseCase } from '../domain/use-cases/threads';
import { RestoreThreadUseCase } from '../domain/use-cases/threads';
import { RestorePostUseCase } from '../domain/use-cases/posts';
import { AssignRoleUseCase } from '../domain/use-cases/roles';
import { RevokeRoleUseCase } from '../domain/use-cases/roles';
import { GetModerationAuditLogsUseCase } from '../domain/use-cases/moderation';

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
    services: { permissionService, notificationService, realtimeService },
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
    realtimeService,
  );
  const unlockThreadUseCase = new UnlockThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    moderationAuditRepository,
    realtimeService,
  );
  const pinThreadUseCase = new PinThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    moderationAuditRepository,
    realtimeService,
  );
  const unpinThreadUseCase = new UnpinThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    moderationAuditRepository,
    realtimeService,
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
