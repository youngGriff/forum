import { Infrastructure } from './createInfrastructure';
import { GetNotificationsUseCase } from '../domain/use-cases/notifications';
import { GetUnreadNotificationCountUseCase } from '../domain/use-cases/notifications';
import { MarkAllNotificationsReadUseCase } from '../domain/use-cases/notifications';
import { MarkNotificationReadUseCase } from '../domain/use-cases/notifications';
import { GetNotificationPreferencesUseCase } from '../domain/use-cases/notifications';
import { UpdateNotificationPreferencesUseCase } from '../domain/use-cases/notifications';
import { MarkNotificationTypeReadUseCase } from '../domain/use-cases/notifications';
import { MuteThreadNotificationsUseCase } from '../domain/use-cases/notifications';
import { UnmuteThreadNotificationsUseCase } from '../domain/use-cases/notifications';
import { MuteCategoryNotificationsUseCase } from '../domain/use-cases/notifications';
import { UnmuteCategoryNotificationsUseCase } from '../domain/use-cases/notifications';

export const createNotificationUseCases = (infra: Infrastructure) => {
  const {
    repositories: {
      categoryRepository,
      notificationPreferencesRepository,
      notificationRepository,
      threadRepository,
    },
  } = infra;

  const getNotificationsUseCase = new GetNotificationsUseCase(notificationRepository);
  const getUnreadNotificationCountUseCase = new GetUnreadNotificationCountUseCase(
    notificationRepository,
  );
  const markAllNotificationsReadUseCase = new MarkAllNotificationsReadUseCase(
    notificationRepository,
  );
  const markNotificationReadUseCase = new MarkNotificationReadUseCase(notificationRepository);
  const getNotificationPreferencesUseCase = new GetNotificationPreferencesUseCase(
    notificationPreferencesRepository,
  );
  const updateNotificationPreferencesUseCase = new UpdateNotificationPreferencesUseCase(
    notificationPreferencesRepository,
  );
  const markNotificationTypeReadUseCase = new MarkNotificationTypeReadUseCase(
    notificationRepository,
  );
  const muteThreadNotificationsUseCase = new MuteThreadNotificationsUseCase(
    threadRepository,
    notificationPreferencesRepository,
  );
  const unmuteThreadNotificationsUseCase = new UnmuteThreadNotificationsUseCase(
    threadRepository,
    notificationPreferencesRepository,
  );
  const muteCategoryNotificationsUseCase = new MuteCategoryNotificationsUseCase(
    categoryRepository,
    notificationPreferencesRepository,
  );
  const unmuteCategoryNotificationsUseCase = new UnmuteCategoryNotificationsUseCase(
    categoryRepository,
    notificationPreferencesRepository,
  );

  return {
    getNotificationsUseCase,
    getUnreadNotificationCountUseCase,
    markAllNotificationsReadUseCase,
    markNotificationReadUseCase,
    getNotificationPreferencesUseCase,
    updateNotificationPreferencesUseCase,
    markNotificationTypeReadUseCase,
    muteThreadNotificationsUseCase,
    unmuteThreadNotificationsUseCase,
    muteCategoryNotificationsUseCase,
    unmuteCategoryNotificationsUseCase,
  };
};

export type NotificationUseCases = ReturnType<typeof createNotificationUseCases>;
