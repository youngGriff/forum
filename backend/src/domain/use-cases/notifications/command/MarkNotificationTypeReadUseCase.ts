import { INotificationRepository } from '../../../repositories/INotificationRepository';
import { NotificationType } from '../../../types/NotificationPreferences';

export type MarkNotificationTypeReadInput = {
  userId: string;
  type: NotificationType;
};

export class MarkNotificationTypeReadUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(input: MarkNotificationTypeReadInput): Promise<void> {
    await this.notificationRepository.markAllReadByType(input.userId, input.type);
  }
}
