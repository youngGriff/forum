import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';

type ReportPostDialogProps = {
  open: boolean;
  reason: string;
  reasonError: string | null;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onReasonChange: (reason: string) => void;
  onReasonErrorChange: (error: string | null) => void;
  onSubmit: (reason: string) => void;
};

export const ReportPostDialog = ({
  open,
  reason,
  reasonError,
  isPending,
  onOpenChange,
  onReasonChange,
  onReasonErrorChange,
  onSubmit,
}: ReportPostDialogProps) => {
  const closeDialog = () => onOpenChange(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report post</DialogTitle>
          <DialogDescription>
            Leave enough detail for moderators to understand why this post should be reviewed.
          </DialogDescription>
        </DialogHeader>

        <Textarea
          className="mt-4 min-h-28 resize-y"
          value={reason}
          onChange={(event) => {
            onReasonChange(event.target.value);
            if (reasonError) {
              onReasonErrorChange(null);
            }
          }}
          placeholder="Explain what is wrong with this post"
        />
        <p className="mt-2 text-xs text-white/45">{reason.trim().length}/1000</p>
        {reasonError ? <p className="mt-2 text-sm text-red-400">{reasonError}</p> : null}

        <DialogFooter>
          <Button variant="secondary" onClick={closeDialog}>
            Cancel
          </Button>
          <Button
            disabled={isPending}
            onClick={() => {
              const trimmed = reason.trim();
              if (trimmed.length < 10) {
                onReasonErrorChange('Please provide at least 10 characters.');
                return;
              }

              onSubmit(trimmed);
            }}
          >
            Send report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
