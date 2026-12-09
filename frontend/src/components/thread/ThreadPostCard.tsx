import type { FormEvent, RefObject } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Quote } from 'lucide-react';
import type { PostItem, ReactionType } from '../../api/types';
import { getAvatarVariantUrl } from '../../lib/avatar';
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
import { MarkdownContent } from '../post/MarkdownContent';
import { MarkdownEditor } from '../post/MarkdownEditor';
import { PostReactions } from '../post/PostReactions';

type ThreadPostCardProps = {
  post: PostItem;
  currentUserId: string | null;
  isAdmin: boolean;
  isBanned: boolean;
  canWrite: boolean;
  threadLocked: boolean;
  isEditing: boolean;
  editContent: string;
  editError: string | null;
  editDraftMessage: string | null;
  deleteDialogOpen: boolean;
  isSavePending: boolean;
  isReportPending: boolean;
  isDeletePending: boolean;
  isUpdatePending: boolean;
  isReactionPending: boolean;
  editTextareaRef: RefObject<HTMLTextAreaElement>;
  onActionStart: () => void;
  onSaveToggle: (post: PostItem) => void;
  onQuote: (post: PostItem) => void;
  onReport: (postId: string) => void;
  onBanAuthor: (authorId: string) => void;
  onDeleteOpenChange: (open: boolean) => void;
  onConfirmDelete: () => void;
  onEditStart: () => void;
  onEditCancel: () => void;
  onEditContentChange: (content: string) => void;
  onEditSubmit: (content: string) => void;
  onToggleReaction: (nextReaction: ReactionType | null) => void;
  onUploadImage: (file: File) => Promise<{ url: string; markdown: string; altText: string }>;
};

export const ThreadPostCard = ({
  post,
  currentUserId,
  isAdmin,
  isBanned,
  canWrite,
  threadLocked,
  isEditing,
  editContent,
  editError,
  editDraftMessage,
  deleteDialogOpen,
  isSavePending,
  isReportPending,
  isDeletePending,
  isUpdatePending,
  isReactionPending,
  editTextareaRef,
  onActionStart,
  onSaveToggle,
  onQuote,
  onReport,
  onBanAuthor,
  onDeleteOpenChange,
  onConfirmDelete,
  onEditStart,
  onEditCancel,
  onEditContentChange,
  onEditSubmit,
  onToggleReaction,
  onUploadImage,
}: ThreadPostCardProps) => {
  const canDeletePost =
    Boolean(currentUserId) && !isBanned && (isAdmin || currentUserId === post.authorId);
  const canEditPost =
    Boolean(currentUserId) && !isBanned && currentUserId === post.authorId && !threadLocked;

  const handleEditSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onEditSubmit(editContent.trim());
  };

  return (
    <article
      id={`post-${post.id}`}
      className="scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5 text-xs font-semibold text-cyan-200">
            {post.author.avatar ? (
              <img
                src={
                  getAvatarVariantUrl(post.author.avatar, 'preview') ??
                  getAvatarVariantUrl(post.author.avatar, 'original') ??
                  undefined
                }
                alt={post.author.username}
                className="h-full w-full object-cover"
              />
            ) : (
              (post.author.username[0]?.toUpperCase() ?? '?')
            )}
          </div>
          <div>
            <Link
              className="text-sm text-cyan-200 transition hover:text-cyan-100"
              to={`/u/${post.author.username}`}
            >
              {post.author.username}
            </Link>
            {post.updatedAt !== post.createdAt ? (
              <p className="mt-1 text-xs text-white/35">
                edited {new Date(post.updatedAt).toLocaleString()}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentUserId ? (
            <>
              <Button
                type="button"
                variant={post.isSaved ? 'success' : 'ghost'}
                size="sm"
                disabled={isSavePending}
                title={post.isSaved ? 'Remove from saved posts' : 'Save this post'}
                onClick={() => {
                  onActionStart();
                  onSaveToggle(post);
                }}
              >
                <Bookmark className="h-4 w-4" />
                {post.isSaved ? 'Saved' : 'Save'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!canWrite}
                title={canWrite ? 'Insert quote into reply' : 'You cannot reply right now'}
                onClick={() => onQuote(post)}
              >
                <Quote className="h-4 w-4" />
                Quote
              </Button>
            </>
          ) : null}

          {currentUserId && !isBanned && post.authorId !== currentUserId ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isReportPending}
              onClick={() => {
                onActionStart();
                onReport(post.id);
              }}
            >
              Report
            </Button>
          ) : null}

          {isAdmin && post.authorId !== currentUserId ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onBanAuthor(post.authorId)}
            >
              Ban
            </Button>
          ) : null}

          {canDeletePost ? (
            <AlertDialog open={deleteDialogOpen} onOpenChange={onDeleteOpenChange}>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={isDeletePending}
                  onClick={onActionStart}
                >
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this post?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The post will be soft-deleted and hidden from the regular thread view.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel asChild>
                    <Button variant="secondary">Cancel</Button>
                  </AlertDialogCancel>
                  <AlertDialogAction asChild>
                    <Button
                      variant="destructive"
                      disabled={isDeletePending}
                      onClick={onConfirmDelete}
                    >
                      Delete post
                    </Button>
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}

          {canEditPost ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isUpdatePending}
              onClick={onEditStart}
            >
              Edit
            </Button>
          ) : null}
        </div>
      </div>

      {isEditing ? (
        <form className="mt-3" onSubmit={handleEditSubmit}>
          <MarkdownEditor
            value={editContent}
            onChange={onEditContentChange}
            disabled={isUpdatePending}
            textareaRef={editTextareaRef}
            minHeightClassName="min-h-28"
            onUploadImage={onUploadImage}
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-white/50">{editContent.trim().length}/10000</p>
              {editDraftMessage ? (
                <p className="mt-1 text-xs text-white/45">{editDraftMessage}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" onClick={onEditCancel}>
                Cancel
              </Button>
              <Button type="submit" disabled={isUpdatePending}>
                Save
              </Button>
            </div>
          </div>
          {editError ? <p className="mt-2 text-sm text-red-400">{editError}</p> : null}
        </form>
      ) : (
        <>
          <div className="mt-3">
            <MarkdownContent content={post.content} quotes={post.quotes} />
          </div>
          <PostReactions
            post={post}
            currentUserId={currentUserId}
            isBanned={isBanned}
            isPending={isReactionPending}
            onToggle={onToggleReaction}
          />
        </>
      )}
    </article>
  );
};
