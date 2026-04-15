import { INotificationPreferencesRepository } from '../../../repositories/INotificationPreferencesRepository';
import { NotificationPreferences } from '../../../types/NotificationPreferences';

export type UpdateNotificationPreferencesInput = Partial<NotificationPreferences> & {
  userId: string;
};

export class UpdateNotificationPreferencesUseCase {
  constructor(
    private readonly notificationPreferencesRepository: INotificationPreferencesRepository,
  ) {}

  async execute(input: UpdateNotificationPreferencesInput): Promise<NotificationPreferences> {
    const { userId, ...patch } = input;
    return this.notificationPreferencesRepository.updatePreferences(userId, patch);
  }
}
