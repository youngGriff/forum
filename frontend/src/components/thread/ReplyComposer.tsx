import type { FormEvent, RefObject } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/button';
import { MarkdownEditor } from '../post/MarkdownEditor';

type ReplyComposerProps = {
  isAuthenticated: boolean;
  isBanned: boolean;
  banMessage: string | null;
  isThreadLocked: boolean;
  canWrite: boolean;
  content: string;
  draftMessage: string;
  formError: string | null;
  isPending: boolean;
  textareaRef: RefObject<HTMLTextAreaElement>;
  onContentChange: (content: string) => void;
  onSubmit: () => void;
  onUploadImage: (file: File) => Promise<{ url: string; markdown: string; altText: string }>;
};

export const ReplyComposer = ({
  isAuthenticated,
  isBanned,
  banMessage,
  isThreadLocked,
  canWrite,
  content,
  draftMessage,
  formError,
  isPending,
  textareaRef,
  onContentChange,
  onSubmit,
  onUploadImage,
}: ReplyComposerProps) => {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-white/70">Reply</p>
          <p className="mt-1 text-xs text-white/45">
            Markdown supported. Use quotes, emphasis, links, and code blocks.
          </p>
        </div>
        {isThreadLocked ? (
          <span className="text-xs text-amber-200/90">Thread is locked</span>
        ) : null}
      </div>

      {!isAuthenticated ? (
        <p className="mt-3 text-sm text-white/60">
          <Link className="text-cyan-200 transition hover:text-cyan-100" to="/login">
            Sign in to reply.
          </Link>
        </p>
      ) : isBanned ? (
        <p className="mt-3 text-sm text-red-300">{banMessage}</p>
      ) : (
        <form className="mt-3" onSubmit={handleSubmit}>
          <MarkdownEditor
            value={content}
            onChange={onContentChange}
            placeholder="Write your reply..."
            disabled={!canWrite || isPending}
            textareaRef={textareaRef}
            previewEmptyMessage="Nothing to preview yet. Start writing and your markdown will render here."
            onUploadImage={onUploadImage}
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-white/50">{content.trim().length}/10000</p>
              <p className="mt-1 text-xs text-white/45">{draftMessage}</p>
            </div>
            <Button type="submit" disabled={!canWrite || isPending}>
              Post reply
            </Button>
          </div>
          {formError ? <p className="mt-2 text-sm text-red-400">{formError}</p> : null}
        </form>
      )}
    </div>
  );
};
