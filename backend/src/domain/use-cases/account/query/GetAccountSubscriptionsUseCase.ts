import { IThreadSubscriptionRepository } from '../../../repositories/IThreadSubscriptionRepository';
import { SubscribedThread } from '../../../types/SubscribedThread';

export class GetAccountSubscriptionsUseCase {
  constructor(private readonly threadSubscriptionRepository: IThreadSubscriptionRepository) {}

  async execute(userId: string, limit = 20): Promise<SubscribedThread[]> {
    return this.threadSubscriptionRepository.findSubscribedThreads(userId, limit);
  }
}
