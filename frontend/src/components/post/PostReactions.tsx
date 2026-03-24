import {
  Flame,
  Heart,
  Laugh,
  MessageCircleQuestion,
  ThumbsUp,
  type LucideIcon,
} from 'lucide-react';
import { PostItem, ReactionType } from '../../api/types';
import { Button } from '../ui/button';

const REACTION_OPTIONS: Array<{
  type: ReactionType;
  label: string;
  Icon: LucideIcon;
}> = [
  { type: 'like', label: 'Like', Icon: ThumbsUp },
  { type: 'heart', label: 'Heart', Icon: Heart },
  { type: 'fire', label: 'Fire', Icon: Flame },
  { type: 'thinking', label: 'Thinking', Icon: MessageCircleQuestion },
  { type: 'laugh', label: 'Laugh', Icon: Laugh },
];

type PostReactionsProps = {
  post: PostItem;
  currentUserId: string | null;
  isBanned: boolean;
  isPending: boolean;
  onToggle: (nextReaction: ReactionType | null) => void;
};

const getDisabledReason = (
  currentUserId: string | null,
  isBanned: boolean,
  postAuthorId: string,
) => {
  if (!currentUserId) {
    return 'Sign in to react';
  }

  if (isBanned) {
    return 'Banned users cannot react';
  }

  if (currentUserId === postAuthorId) {
    return 'You cannot react to your own post';
  }

  return null;
};

export const PostReactions = ({
  post,
  currentUserId,
  isBanned,
  isPending,
  onToggle,
}: PostReactionsProps) => {
  const disabledReason = getDisabledReason(currentUserId, isBanned, post.authorId);
  const canReact = !disabledReason;

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        {REACTION_OPTIONS.map(({ type, label, Icon }) => {
          const count = post.reactions.counts[type] ?? 0;
          const isActive = post.reactions.userReaction === type;

          return (
            <Button
              key={type}
              type="button"
              variant="ghost"
              size="sm"
              aria-label={isActive ? `Remove ${label}` : `React with ${label}`}
              title={disabledReason ?? (isActive ? `Remove ${label}` : `React with ${label}`)}
              disabled={!canReact || isPending}
              onClick={() => onToggle(isActive ? null : type)}
              className={
                isActive
                  ? 'h-auto rounded-full border border-cyan-300/35 bg-cyan-400/15 px-3 py-1.5 text-xs font-medium text-cyan-100 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.08)] hover:bg-cyan-400/15'
                  : 'h-auto rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/75 hover:border-white/20 hover:bg-white/[0.08] disabled:hover:border-white/10 disabled:hover:bg-white/[0.04]'
              }
            >
              <Icon className="h-3.5 w-3.5" />
              <span
                className={
                  isActive
                    ? 'rounded-full bg-cyan-200/15 px-1.5 py-0.5 text-[11px] text-cyan-100'
                    : 'rounded-full bg-white/10 px-1.5 py-0.5 text-[11px] text-white/65'
                }
              >
                {count}
              </span>
            </Button>
          );
        })}
      </div>

      {!canReact ? <p className="mt-2 text-xs text-white/45">{disabledReason}</p> : null}
    </div>
  );
};
