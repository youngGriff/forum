import { Infrastructure } from './createInfrastructure.js';
import { createAuthUseCases } from './createAuthUseCases.js';
import { createAccountUseCases } from './createAccountUseCases.js';
import { createForumUseCases } from './createForumUseCases.js';
import { createModerationUseCases } from './createModerationUseCases.js';
import { createNotificationUseCases } from './createNotificationUseCases.js';

export const createUseCases = (infra: Infrastructure, config: { frontendUrl: string }) => {
  return {
    ...createAuthUseCases(infra, config),
    ...createAccountUseCases(infra),
    ...createForumUseCases(infra),
    ...createModerationUseCases(infra),
    ...createNotificationUseCases(infra),
  };
};

export type UseCases = ReturnType<typeof createUseCases>;
