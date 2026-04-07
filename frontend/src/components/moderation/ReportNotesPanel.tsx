import { useState } from 'react';
import { ReportNote } from '../../api/types';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';

type ReportNotesPanelProps = {
  notes: (ReportNote & { author: { username: string } | null })[];
  isPending: boolean;
  onAddNote: (note: string) => void;
};

const formatDateTime = (value: string) => new Date(value).toLocaleString();

export const ReportNotesPanel = ({ notes, isPending, onAddNote }: ReportNotesPanelProps) => {
  const [note, setNote] = useState('');

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Moderator notes</h2>
          <p className="mt-1 text-sm text-white/60">
            Keep private context and handoff breadcrumbs for the next reviewer.
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/65">
          {notes.length}
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {notes.length > 0 ? (
          notes.map((item) => (
            <article key={item.id} className="rounded-xl border border-white/8 bg-[#07131b]/55 p-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-white/50">
                <span>@{item.author?.username ?? item.authorUserId}</span>
                <span>{formatDateTime(item.createdAt)}</span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/88">{item.note}</p>
            </article>
          ))
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 bg-black/10 p-4 text-sm text-white/55">
            No moderator notes yet.
          </div>
        )}
      </div>

      <div className="mt-4">
        <Textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Add a moderator-only note"
          className="min-h-24 resize-y border-white/12 bg-white/[0.03]"
        />
        <div className="mt-3 flex justify-end">
          <Button
            type="button"
            disabled={isPending || note.trim().length === 0}
            onClick={() => {
              onAddNote(note.trim());
              setNote('');
            }}
          >
            Save note
          </Button>
        </div>
      </div>
    </section>
  );
};
