import { NotFoundError } from '../../../errors';
import { IThreadRepository } from '../../../repositories/IThreadRepository';
import { IThreadSubscriptionRepository } from '../../../repositories/IThreadSubscriptionRepository';

export class UnsubscribeFromThreadUseCase {
  constructor(
    private readonly threadRepository: IThreadRepository,
    private readonly threadSubscriptionRepository: IThreadSubscriptionRepository,
  ) {}

  async execute(requesterId: string, threadId: string): Promise<{ subscribed: false }> {
    const thread = await this.threadRepository.findById(threadId);
    if (!thread) {
      throw new NotFoundError('Thread not found');
    }

    await this.threadSubscriptionRepository.unsubscribe(requesterId, threadId);

    return { subscribed: false };
  }
}
