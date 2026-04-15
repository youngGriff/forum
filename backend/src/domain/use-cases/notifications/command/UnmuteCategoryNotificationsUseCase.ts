import { NotFoundError } from '../../../errors';
import { ICategoryRepository } from '../../../repositories/ICategoryRepository';
import { INotificationPreferencesRepository } from '../../../repositories/INotificationPreferencesRepository';

export class UnmuteCategoryNotificationsUseCase {
  constructor(
    private readonly categoryRepository: ICategoryRepository,
    private readonly notificationPreferencesRepository: INotificationPreferencesRepository,
  ) {}

  async execute(userId: string, categoryId: string): Promise<void> {
    const category = await this.categoryRepository.findById(categoryId);
    if (!category) {
      throw new NotFoundError('Category not found');
    }

    await this.notificationPreferencesRepository.unmuteCategory(userId, categoryId);
  }
}
