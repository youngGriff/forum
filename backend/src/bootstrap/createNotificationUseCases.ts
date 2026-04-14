import { Infrastructure } from './createInfrastructure';
import { GetNotificationsUseCase } from '../domain/use-cases/notifications/GetNotificationsUseCase';
import { GetUnreadNotificationCountUseCase } from '../domain/use-cases/notifications/GetUnreadNotificationCountUseCase';
import { MarkAllNotificationsReadUseCase } from '../domain/use-cases/notifications/MarkAllNotificationsReadUseCase';
import { MarkNotificationReadUseCase } from '../domain/use-cases/notifications/MarkNotificationReadUseCase';
import { GetNotificationPreferencesUseCase } from '../domain/use-cases/notifications/GetNotificationPreferencesUseCase';
import { UpdateNotificationPreferencesUseCase } from '../domain/use-cases/notifications/UpdateNotificationPreferencesUseCase';
import { MarkNotificationTypeReadUseCase } from '../domain/use-cases/notifications/MarkNotificationTypeReadUseCase';
import { MuteThreadNotificationsUseCase } from '../domain/use-cases/notifications/MuteThreadNotificationsUseCase';
import { UnmuteThreadNotificationsUseCase } from '../domain/use-cases/notifications/UnmuteThreadNotificationsUseCase';
import { MuteCategoryNotificationsUseCase } from '../domain/use-cases/notifications/MuteCategoryNotificationsUseCase';
import { UnmuteCategoryNotificationsUseCase } from '../domain/use-cases/notifications/UnmuteCategoryNotificationsUseCase';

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
