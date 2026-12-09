import type { RefObject } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../ui/alert-dialog';
import { Button } from '../ui/button';

type ThreadHeaderProps = {
  headerRef: RefObject<HTMLDivElement>;
  threadId: string | undefined;
  title: string;
  categoryName: string | undefined;
  viewCount: number | undefined;
  isPinned: boolean;
  isLocked: boolean;
  canModerate: boolean;
  canDeleteThread: boolean;
  deleteThreadOpen: boolean;
  isPinPending: boolean;
  isLockPending: boolean;
  isDeletePending: boolean;
  onDeleteThreadOpenChange: (open: boolean) => void;
  onTogglePin: () => void;
  onToggleLock: () => void;
  onDeleteThread: () => void;
  onActionStart: () => void;
};

export const ThreadHeader = ({
  headerRef,
  threadId,
  title,
  categoryName,
  viewCount,
  isPinned,
  isLocked,
  canModerate,
  canDeleteThread,
  deleteThreadOpen,
  isPinPending,
  isLockPending,
  isDeletePending,
  onDeleteThreadOpenChange,
  onTogglePin,
  onToggleLock,
  onDeleteThread,
  onActionStart,
}: ThreadHeaderProps) => (
  <div
    ref={headerRef}
    className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
  >
    <div>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-white/70">
        {categoryName && viewCount !== undefined
          ? `In ${categoryName} · ${viewCount} views`
          : 'Posts will appear here.'}
      </p>
    </div>

    <div className="flex flex-wrap items-center gap-2">
      {isPinned ? (
        <span className="rounded-full bg-cyan-400/15 px-2 py-1 text-xs text-cyan-200">Pinned</span>
      ) : null}
      {isLocked ? (
        <span className="rounded-full bg-amber-400/15 px-2 py-1 text-xs text-amber-200">
          Locked
        </span>
      ) : null}

      {canModerate ? (
        <>
          <Button
            type="button"
            variant="secondary"
            disabled={isPinPending}
            onClick={() => {
              onActionStart();
              onTogglePin();
            }}
          >
            {isPinned ? 'Unpin' : 'Pin'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={isLockPending}
            onClick={() => {
              onActionStart();
              onToggleLock();
            }}
          >
            {isLocked ? 'Unlock' : 'Lock'}
          </Button>
          {threadId ? (
            <Link
              className="text-sm text-white/60 hover:text-cyan-200"
              to={`/moderation/audit?threadId=${threadId}`}
            >
              History
            </Link>
          ) : null}
        </>
      ) : null}

      {canDeleteThread ? (
        <AlertDialog open={deleteThreadOpen} onOpenChange={onDeleteThreadOpenChange}>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeletePending}
              onClick={onActionStart}
            >
              Delete thread
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this thread?</AlertDialogTitle>
              <AlertDialogDescription>
                This action soft-deletes the thread and cannot be undone from the UI.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel asChild>
                <Button variant="secondary">Cancel</Button>
              </AlertDialogCancel>
              <AlertDialogAction asChild>
                <Button variant="destructive" disabled={isDeletePending} onClick={onDeleteThread}>
                  Delete thread
                </Button>
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  </div>
);
