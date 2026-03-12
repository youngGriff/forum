import { Infrastructure } from './createInfrastructure';
import { GetNotificationsUseCase } from '../domain/use-cases/GetNotificationsUseCase';
import { GetUnreadNotificationCountUseCase } from '../domain/use-cases/GetUnreadNotificationCountUseCase';
import { MarkAllNotificationsReadUseCase } from '../domain/use-cases/MarkAllNotificationsReadUseCase';
import { MarkNotificationReadUseCase } from '../domain/use-cases/MarkNotificationReadUseCase';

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
