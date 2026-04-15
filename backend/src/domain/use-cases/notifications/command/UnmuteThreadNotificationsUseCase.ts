import { NotFoundError } from '../../../errors';
import { INotificationPreferencesRepository } from '../../../repositories/INotificationPreferencesRepository';
import { IThreadRepository } from '../../../repositories/IThreadRepository';

export class UnmuteThreadNotificationsUseCase {
  constructor(
    private readonly threadRepository: IThreadRepository,
    private readonly notificationPreferencesRepository: INotificationPreferencesRepository,
  ) {}

  async execute(userId: string, threadId: string): Promise<void> {
    const thread = await this.threadRepository.findById(threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    await this.notificationPreferencesRepository.unmuteThread(userId, threadId);
  }
}
