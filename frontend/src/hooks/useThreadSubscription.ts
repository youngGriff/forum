import { useMutation, useQueryClient } from '@tanstack/react-query';
import { subscribeToThread, unsubscribeFromThread } from '../api/threads.api';
import { ThreadPageResponse } from '../api/types';
import { normalizeApiError } from '../lib/apiErrors';
import { queryKeys } from '../lib/queryKeys';

type ToggleSubscriptionInput = {
  nextSubscribed: boolean;
};

type SnapshotEntry = readonly [readonly unknown[], ThreadPageResponse | undefined];

const updateThreadSubscriptionData = (
  data: ThreadPageResponse | undefined,
  nextSubscribed: boolean,
) => {
  if (!data) {
    return data;
  }

  return {
    ...data,
    data: {
      ...data.data,
      thread: {
        ...data.data.thread,
        isSubscribed: nextSubscribed,
      },
    },
  };
};

export const useThreadSubscription = (
  threadId: string | undefined,
  onError?: (message: string) => void,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ nextSubscribed }: ToggleSubscriptionInput) => {
      if (!threadId) {
        throw new Error('Missing thread id');
      }

      return nextSubscribed ? subscribeToThread(threadId) : unsubscribeFromThread(threadId);
    },
    onMutate: async ({ nextSubscribed }) => {
      if (!threadId) {
        return { previousEntries: [] as SnapshotEntry[] };
      }

      await queryClient.cancelQueries({ queryKey: queryKeys.posts.all(threadId) });
      const previousEntries = queryClient.getQueriesData<ThreadPageResponse>({
        queryKey: queryKeys.posts.all(threadId),
      });

      queryClient.setQueriesData<ThreadPageResponse>(
        { queryKey: queryKeys.posts.all(threadId) },
        (current) => updateThreadSubscriptionData(current, nextSubscribed),
      );

      return { previousEntries };
    },
    onError: (error, _variables, context) => {
      context?.previousEntries.forEach(([queryKey, previousData]) => {
        queryClient.setQueryData(queryKey, previousData);
      });

      onError?.(normalizeApiError(error).message);
    },
    onSettled: async () => {
      if (!threadId) {
        return;
      }

      await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all(threadId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.subscriptionsAll() });
    },
  });
};
