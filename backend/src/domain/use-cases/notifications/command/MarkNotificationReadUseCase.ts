import { INotificationRepository } from '../../../repositories/INotificationRepository';

export type MarkNotificationReadInput = {
  userId: string;
  notificationId: string;
};

export class MarkNotificationReadUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(input: MarkNotificationReadInput): Promise<void> {
    await this.notificationRepository.markRead(input.notificationId, input.userId);
  }
}
