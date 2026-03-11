import { Infrastructure } from './createInfrastructure';
import { createAuthUseCases } from './createAuthUseCases';
import { createForumUseCases } from './createForumUseCases';
import { createModerationUseCases } from './createModerationUseCases';

export const createUseCases = (infra: Infrastructure, config: { frontendUrl: string }) => {
  return {
    ...createAuthUseCases(infra, config),
    ...createForumUseCases(infra),
    ...createModerationUseCases(infra),
  };
};

export type UseCases = ReturnType<typeof createUseCases>;

