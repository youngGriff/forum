import { INotificationRepository } from '../../../repositories/INotificationRepository';
import { Pagination } from '../../../types/Pagination';
import { Notification } from '../../../entities/Notification';

export type GetNotificationsInput = {
  userId: string;
  pagination: Pagination;
};

export type GetNotificationsResult = {
  notifications: Notification[];
  total: number;
  unreadCount: number;
};

export class GetNotificationsUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(input: GetNotificationsInput): Promise<GetNotificationsResult> {
    return this.notificationRepository.findByUser(input.userId, input.pagination);
  }
}
