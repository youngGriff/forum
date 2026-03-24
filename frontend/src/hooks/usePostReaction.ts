import { useMutation, useQueryClient } from '@tanstack/react-query';
import { reactToPost, removeReaction } from '../api/posts.api';
import { PostItem, ReactionType, ThreadPageResponse } from '../api/types';
import { queryKeys } from '../lib/queryKeys';
import { normalizeApiError } from '../lib/apiErrors';

type ToggleReactionInput = {
  postId: string;
  nextReaction: ReactionType | null;
};

type SnapshotEntry = readonly [readonly unknown[], ThreadPageResponse | undefined];

const updateReactionSummary = (post: PostItem, nextReaction: ReactionType | null): PostItem => {
  const previousReaction = post.reactions.userReaction;

  if (previousReaction === nextReaction) {
    return post;
  }

  const counts = { ...post.reactions.counts };

  if (previousReaction) {
    counts[previousReaction] = Math.max(0, (counts[previousReaction] ?? 0) - 1);
  }

  if (nextReaction) {
    counts[nextReaction] = (counts[nextReaction] ?? 0) + 1;
  }

  return {
    ...post,
    reactions: {
      counts,
      userReaction: nextReaction,
    },
  };
};

const updateThreadReactionData = (
  data: ThreadPageResponse | undefined,
  postId: string,
  nextReaction: ReactionType | null,
) => {
  if (!data) {
    return data;
  }

  return {
    ...data,
    data: {
      ...data.data,
      posts: data.data.posts.map((post) =>
        post.id === postId ? updateReactionSummary(post, nextReaction) : post,
      ),
    },
  };
};

export const usePostReaction = (
  threadId: string | undefined,
  onError?: (message: string) => void,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId, nextReaction }: ToggleReactionInput) => {
      if (!threadId) {
        throw new Error('Missing thread id');
      }

      return nextReaction ? reactToPost(postId, nextReaction) : removeReaction(postId);
    },
    onMutate: async ({ postId, nextReaction }) => {
      if (!threadId) {
        return { previousEntries: [] as SnapshotEntry[] };
      }

      await queryClient.cancelQueries({ queryKey: queryKeys.posts.all(threadId) });
      const previousEntries = queryClient.getQueriesData<ThreadPageResponse>({
        queryKey: queryKeys.posts.all(threadId),
      });

      queryClient.setQueriesData<ThreadPageResponse>(
        { queryKey: queryKeys.posts.all(threadId) },
        (current) => updateThreadReactionData(current, postId, nextReaction),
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
    },
  });
};
