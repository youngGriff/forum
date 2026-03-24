import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

type ReportActionPanelProps = {
  isPending: boolean;
  onResolve: (note: string) => void;
  onDismiss: (note: string) => void;
  onCancel?: () => void;
  resolveFallback?: string;
  dismissFallback?: string;
  compact?: boolean;
};

export const ReportActionPanel = ({
  isPending,
  onResolve,
  onDismiss,
  onCancel,
  resolveFallback = 'Resolved',
  dismissFallback = 'Dismissed',
  compact = false,
}: ReportActionPanelProps) => {
  const [note, setNote] = useState('');

  const submitResolve = () => {
    onResolve(note.trim() || resolveFallback);
    setNote('');
  };

  const submitDismiss = () => {
    onDismiss(note.trim() || dismissFallback);
    setNote('');
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#07131b]/70 p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-white/90">Take action</p>
          <p className="mt-1 text-xs text-white/55">
            Add a note for the audit trail. If left empty, we will save a default note.
          </p>
        </div>
      </div>

      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Optional moderator note"
        className={`mt-3 resize-y border-white/12 bg-white/[0.03] ${
          compact ? 'min-h-20' : 'min-h-28'
        }`}
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="success"
          disabled={isPending}
          onClick={submitResolve}
        >
          Resolve report
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={isPending}
          onClick={submitDismiss}
        >
          Dismiss report
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="secondary"
            disabled={isPending}
            onClick={() => {
              setNote('');
              onCancel();
            }}
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </div>
  );
};
