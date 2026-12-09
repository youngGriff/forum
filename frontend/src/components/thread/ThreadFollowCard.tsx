import { Link } from 'react-router-dom';
import { Button } from '../ui/button';

type ThreadFollowCardProps = {
  isSubscribed: boolean;
  isMuted: boolean;
  isSubscriptionPending: boolean;
  isMutePending: boolean;
  onToggleSubscription: () => void;
  onToggleMute: () => void;
};

export const ThreadFollowCard = ({
  isSubscribed,
  isMuted,
  isSubscriptionPending,
  isMutePending,
  onToggleSubscription,
  onToggleMute,
}: ThreadFollowCardProps) => (
  <section
    className={
      isSubscribed
        ? 'mt-6 rounded-2xl border border-cyan-300/20 bg-cyan-400/10 p-5'
        : 'mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5'
    }
  >
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/75">Thread follow</p>
        <h2 className="mt-2 text-lg font-semibold text-white">
          {isSubscribed ? 'You follow this thread' : 'Stay in the loop'}
        </h2>
        <p className="mt-2 text-sm text-white/65">
          {isSubscribed
            ? 'New replies and thread lock events from this discussion will show up in your notifications.'
            : 'Follow this thread to keep it in your subscriptions list and get notified about updates.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant={isSubscribed ? 'default' : 'secondary'}
          disabled={isSubscriptionPending}
          onClick={onToggleSubscription}
        >
          {isSubscriptionPending ? 'Updating...' : isSubscribed ? 'Following' : 'Follow thread'}
        </Button>
        <Button
          type="button"
          variant={isMuted ? 'default' : 'secondary'}
          disabled={isMutePending}
          onClick={onToggleMute}
        >
          {isMutePending ? 'Updating...' : isMuted ? 'Muted' : 'Mute thread'}
        </Button>
        <Link to="/account" className="text-sm text-white/60 transition hover:text-cyan-200">
          View all followed threads
        </Link>
      </div>
    </div>
  </section>
);
