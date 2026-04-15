import { INotificationPreferencesRepository } from '../../../repositories/INotificationPreferencesRepository';
import { NotificationPreferences } from '../../../types/NotificationPreferences';

export class GetNotificationPreferencesUseCase {
  constructor(
    private readonly notificationPreferencesRepository: INotificationPreferencesRepository,
  ) {}

  async execute(userId: string): Promise<NotificationPreferences> {
    return this.notificationPreferencesRepository.getPreferences(userId);
  }
}
