import { INotificationRepository } from '../../../repositories/INotificationRepository';

export class MarkAllNotificationsReadUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(userId: string): Promise<void> {
    await this.notificationRepository.markAllRead(userId);
  }
}
