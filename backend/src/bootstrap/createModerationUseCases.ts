import { Infrastructure } from './createInfrastructure';
import { GetReportsUseCase } from '../domain/use-cases/GetReportsUseCase';
import { GetReportDetailsUseCase } from '../domain/use-cases/GetReportDetailsUseCase';
import { ResolveReportUseCase } from '../domain/use-cases/ResolveReportUseCase';
import { DismissReportUseCase } from '../domain/use-cases/DismissReportUseCase';
import { BanUserUseCase } from '../domain/use-cases/BanUserUseCase';
import { UnbanUserUseCase } from '../domain/use-cases/UnbanUserUseCase';
import { GetUserBansUseCase } from '../domain/use-cases/GetUserBansUseCase';
import { LockThreadUseCase } from '../domain/use-cases/LockThreadUseCase';
import { UnlockThreadUseCase } from '../domain/use-cases/UnlockThreadUseCase';
import { PinThreadUseCase } from '../domain/use-cases/PinThreadUseCase';
import { UnpinThreadUseCase } from '../domain/use-cases/UnpinThreadUseCase';
import { AssignRoleUseCase } from '../domain/use-cases/AssignRoleUseCase';
import { RevokeRoleUseCase } from '../domain/use-cases/RevokeRoleUseCase';
import { GetModerationAuditLogsUseCase } from '../domain/use-cases/GetModerationAuditLogsUseCase';

export const createModerationUseCases = (infra: Infrastructure) => {
  const {
    repositories: {
      reportRepository,
      userRepository,
      userRoleRepository,
      banRepository,
      refreshTokenRepository,
      threadRepository,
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
    banUserUseCase,
    unbanUserUseCase,
    getUserBansUseCase,
    lockThreadUseCase,
    unlockThreadUseCase,
    pinThreadUseCase,
    unpinThreadUseCase,
    assignRoleUseCase,
    revokeRoleUseCase,
    getModerationAuditLogsUseCase,
  };
};

export type ModerationUseCases = ReturnType<typeof createModerationUseCases>;
