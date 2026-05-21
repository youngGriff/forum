import { describe, expect, it, vi } from 'vitest';
import { NotFoundError } from '../../errors';
import { GetNotificationPreferencesUseCase } from '../notifications/query/GetNotificationPreferencesUseCase';
import { MarkNotificationTypeReadUseCase } from '../notifications/command/MarkNotificationTypeReadUseCase';
import { MuteCategoryNotificationsUseCase } from '../notifications/command/MuteCategoryNotificationsUseCase';
import { MuteThreadNotificationsUseCase } from '../notifications/command/MuteThreadNotificationsUseCase';
import { UnmuteCategoryNotificationsUseCase } from '../notifications/command/UnmuteCategoryNotificationsUseCase';
import { UnmuteThreadNotificationsUseCase } from '../notifications/command/UnmuteThreadNotificationsUseCase';
import { UpdateNotificationPreferencesUseCase } from '../notifications/command/UpdateNotificationPreferencesUseCase';

describe('NotificationControlsUseCase', () => {
  it('returns preferences for the current user', async () => {
    const preferences = {
      newPost: true,
      threadLocked: false,
      quote: true,
      mention: true,
      moderation: true,
      reportReceived: false,
      reportResolved: true,
      reaction: false,
    };
    const getPreferences = vi.fn().mockResolvedValue(preferences);
    const useCase = new GetNotificationPreferencesUseCase({
      getPreferences,
    } as any);

    await expect(useCase.execute('user-1')).resolves.toEqual(preferences);
    expect(getPreferences).toHaveBeenCalledWith('user-1');
  });

  it('updates only the provided preference fields', async () => {
    const updatePreferences = vi.fn().mockResolvedValue({
      newPost: false,
      threadLocked: true,
      quote: true,
      mention: true,
      moderation: true,
      reportReceived: true,
      reportResolved: true,
      reaction: true,
    });
    const useCase = new UpdateNotificationPreferencesUseCase({
      updatePreferences,
    } as any);

    await useCase.execute({
      userId: 'user-1',
      newPost: false,
      reaction: true,
    });

    expect(updatePreferences).toHaveBeenCalledWith('user-1', {
      newPost: false,
      reaction: true,
    });
  });

  it('marks notifications read for a selected type', async () => {
    const markAllReadByType = vi.fn().mockResolvedValue(undefined);
    const useCase = new MarkNotificationTypeReadUseCase({
      markAllReadByType,
    } as any);

    await useCase.execute({ userId: 'user-1', type: 'mention' });

    expect(markAllReadByType).toHaveBeenCalledWith('user-1', 'mention');
  });

  it('mutes and unmutes a thread only when it exists', async () => {
    const threadRepository = {
      findById: vi.fn().mockResolvedValue({ id: 'thread-1' }),
    };
    const notificationPreferencesRepository = {
      muteThread: vi.fn().mockResolvedValue(undefined),
      unmuteThread: vi.fn().mockResolvedValue(undefined),
    };
    const muteUseCase = new MuteThreadNotificationsUseCase(
      threadRepository as any,
      notificationPreferencesRepository as any,
    );
    const unmuteUseCase = new UnmuteThreadNotificationsUseCase(
      threadRepository as any,
      notificationPreferencesRepository as any,
    );

    await muteUseCase.execute('user-1', 'thread-1');
    await unmuteUseCase.execute('user-1', 'thread-1');

    expect(notificationPreferencesRepository.muteThread).toHaveBeenCalledWith('user-1', 'thread-1');
    expect(notificationPreferencesRepository.unmuteThread).toHaveBeenCalledWith(
      'user-1',
      'thread-1',
    );
  });

  it('throws when muting a missing thread', async () => {
    const useCase = new MuteThreadNotificationsUseCase(
      { findById: vi.fn().mockResolvedValue(null) } as any,
      { muteThread: vi.fn() } as any,
    );

    await expect(useCase.execute('user-1', 'thread-404')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('mutes and unmutes a category only when it exists', async () => {
    const categoryRepository = {
      findById: vi.fn().mockResolvedValue({ id: 'category-1' }),
    };
    const notificationPreferencesRepository = {
      muteCategory: vi.fn().mockResolvedValue(undefined),
      unmuteCategory: vi.fn().mockResolvedValue(undefined),
    };
    const muteUseCase = new MuteCategoryNotificationsUseCase(
      categoryRepository as any,
      notificationPreferencesRepository as any,
    );
    const unmuteUseCase = new UnmuteCategoryNotificationsUseCase(
      categoryRepository as any,
      notificationPreferencesRepository as any,
    );

    await muteUseCase.execute('user-1', 'category-1');
    await unmuteUseCase.execute('user-1', 'category-1');

    expect(notificationPreferencesRepository.muteCategory).toHaveBeenCalledWith(
      'user-1',
      'category-1',
    );
    expect(notificationPreferencesRepository.unmuteCategory).toHaveBeenCalledWith(
      'user-1',
      'category-1',
    );
  });

  it('throws when muting a missing category', async () => {
    const useCase = new MuteCategoryNotificationsUseCase(
      { findById: vi.fn().mockResolvedValue(null) } as any,
      { muteCategory: vi.fn() } as any,
    );

    await expect(useCase.execute('user-1', 'category-404')).rejects.toBeInstanceOf(NotFoundError);
  });
});
