import { Infrastructure } from './createInfrastructure';
import { GetNotificationsUseCase } from '../domain/use-cases/notifications/GetNotificationsUseCase';
import { GetUnreadNotificationCountUseCase } from '../domain/use-cases/notifications/GetUnreadNotificationCountUseCase';
import { MarkAllNotificationsReadUseCase } from '../domain/use-cases/notifications/MarkAllNotificationsReadUseCase';
import { MarkNotificationReadUseCase } from '../domain/use-cases/notifications/MarkNotificationReadUseCase';

export const createNotificationUseCases = (infra: Infrastructure) => {
  const {
    repositories: { notificationRepository },
  } = infra;

  const getNotificationsUseCase = new GetNotificationsUseCase(notificationRepository);
  const getUnreadNotificationCountUseCase = new GetUnreadNotificationCountUseCase(
    notificationRepository,
  );
  const markAllNotificationsReadUseCase = new MarkAllNotificationsReadUseCase(
    notificationRepository,
  );
  const markNotificationReadUseCase = new MarkNotificationReadUseCase(notificationRepository);

  return {
    getNotificationsUseCase,
    getUnreadNotificationCountUseCase,
    markAllNotificationsReadUseCase,
    markNotificationReadUseCase,
  };
};

export type NotificationUseCases = ReturnType<typeof createNotificationUseCases>;
