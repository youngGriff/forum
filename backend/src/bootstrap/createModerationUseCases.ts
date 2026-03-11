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

export const createModerationUseCases = (infra: Infrastructure) => {
  const {
    repositories: {
      reportRepository,
      userRepository,
      userRoleRepository,
      banRepository,
      refreshTokenRepository,
      threadRepository,
    },
    services: { permissionService },
  } = infra;

  const getReportsUseCase = new GetReportsUseCase(reportRepository, userRoleRepository, permissionService);
  const getReportDetailsUseCase = new GetReportDetailsUseCase(
    reportRepository,
    userRepository,
    userRoleRepository,
    permissionService,
  );
  const resolveReportUseCase = new ResolveReportUseCase(reportRepository, userRoleRepository, permissionService);
  const dismissReportUseCase = new DismissReportUseCase(reportRepository, userRoleRepository, permissionService);

  const banUserUseCase = new BanUserUseCase(
    userRepository,
    userRoleRepository,
    permissionService,
    banRepository,
    refreshTokenRepository,
  );
  const unbanUserUseCase = new UnbanUserUseCase(banRepository, userRoleRepository, permissionService);
  const getUserBansUseCase = new GetUserBansUseCase(banRepository, userRoleRepository, permissionService);

  const lockThreadUseCase = new LockThreadUseCase(threadRepository, userRoleRepository, permissionService, banRepository);
  const unlockThreadUseCase = new UnlockThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
  );
  const pinThreadUseCase = new PinThreadUseCase(threadRepository, userRoleRepository, permissionService, banRepository);
  const unpinThreadUseCase = new UnpinThreadUseCase(
    threadRepository,
    userRoleRepository,
    permissionService,
    banRepository,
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
  };
};

export type ModerationUseCases = ReturnType<typeof createModerationUseCases>;

