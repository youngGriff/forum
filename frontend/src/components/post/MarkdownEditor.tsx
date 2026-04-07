import React, { useMemo, useState } from 'react';
import {
  AtSign,
  Bold,
  Code,
  Eye,
  Italic,
  Link2,
  List,
  MessageSquareQuote,
  PencilLine,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { MarkdownContent } from './MarkdownContent';

type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  textareaRef?: React.RefObject<HTMLTextAreaElement>;
  previewEmptyMessage?: string;
  className?: string;
  minHeightClassName?: string;
};

const wrapSelection = (input: {
  textarea: HTMLTextAreaElement;
  before: string;
  after?: string;
  fallback?: string;
}) => {
  const { textarea, before, after = before, fallback = 'text' } = input;
  const start = textarea.selectionStart ?? 0;
  const end = textarea.selectionEnd ?? 0;
  const selected = textarea.value.slice(start, end);
  const replacement = `${before}${selected || fallback}${after}`;

  return {
    value: `${textarea.value.slice(0, start)}${replacement}${textarea.value.slice(end)}`,
    selectionStart: start + before.length,
    selectionEnd: start + replacement.length - after.length,
  };
};

const prefixSelectionLines = (input: {
  textarea: HTMLTextAreaElement;
  prefix: string;
  fallback: string;
}) => {
  const { textarea, prefix, fallback } = input;
  const start = textarea.selectionStart ?? 0;
  const end = textarea.selectionEnd ?? 0;
  const selected = textarea.value.slice(start, end) || fallback;
  const normalized = selected
    .split('\n')
    .map((line) => `${prefix}${line}`)
    .join('\n');

  return {
    value: `${textarea.value.slice(0, start)}${normalized}${textarea.value.slice(end)}`,
    selectionStart: start,
    selectionEnd: start + normalized.length,
  };
};

export const MarkdownEditor = ({
  value,
  onChange,
  placeholder,
  disabled,
  textareaRef,
  previewEmptyMessage = 'Nothing to preview yet.',
  className = '',
  minHeightClassName = 'min-h-32',
}: MarkdownEditorProps) => {
  const [mode, setMode] = useState<'write' | 'preview'>('write');

  const toolbarActions = useMemo(
    () => [
      {
        label: 'Bold',
        icon: Bold,
        apply: (textarea: HTMLTextAreaElement) =>
          wrapSelection({ textarea, before: '**', fallback: 'bold text' }),
      },
      {
        label: 'Italic',
        icon: Italic,
        apply: (textarea: HTMLTextAreaElement) =>
          wrapSelection({ textarea, before: '_', fallback: 'italic text' }),
      },
      {
        label: 'Quote',
        icon: MessageSquareQuote,
        apply: (textarea: HTMLTextAreaElement) =>
          prefixSelectionLines({ textarea, prefix: '> ', fallback: 'quoted text' }),
      },
      {
        label: 'Code',
        icon: Code,
        apply: (textarea: HTMLTextAreaElement) =>
          wrapSelection({ textarea, before: '`', fallback: 'code' }),
      },
      {
        label: 'Link',
        icon: Link2,
        apply: (textarea: HTMLTextAreaElement) =>
          wrapSelection({
            textarea,
            before: '[',
            after: '](https://example.com)',
            fallback: 'link text',
          }),
      },
      {
        label: 'List',
        icon: List,
        apply: (textarea: HTMLTextAreaElement) =>
          prefixSelectionLines({ textarea, prefix: '- ', fallback: 'list item' }),
      },
      {
        label: 'Mention',
        icon: AtSign,
        apply: (textarea: HTMLTextAreaElement) =>
          wrapSelection({ textarea, before: '@', after: '', fallback: 'username' }),
      },
    ],
    [],
  );

  const applyToolbarAction = (
    transform: (textarea: HTMLTextAreaElement) => {
      value: string;
      selectionStart: number;
      selectionEnd: number;
    },
  ) => {
    if (!textareaRef?.current || disabled) {
      return;
    }

    const textarea = textareaRef.current;
    const next = transform(textarea);

    onChange(next.value);
    setMode('write');

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(next.selectionStart, next.selectionEnd);
    });
  };

  return (
    <div className={`rounded-2xl border border-white/10 bg-black/15 p-2 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-white/8 pb-2">
        <Button
          type="button"
          variant={mode === 'write' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setMode('write')}
        >
          <PencilLine className="h-4 w-4" />
          Write
        </Button>
        <Button
          type="button"
          variant={mode === 'preview' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setMode('preview')}
        >
          <Eye className="h-4 w-4" />
          Preview
        </Button>

        <div className="mx-1 hidden h-6 w-px bg-white/10 sm:block" />

        {toolbarActions.map((action) => {
          const Icon = action.icon;

          return (
            <Button
              key={action.label}
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => applyToolbarAction(action.apply)}
              title={action.label}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{action.label}</span>
            </Button>
          );
        })}
      </div>

      {mode === 'write' ? (
        <Textarea
          ref={textareaRef}
          className={`mt-3 resize-y border-0 bg-transparent px-2 focus-visible:ring-0 ${minHeightClassName}`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          disabled={disabled}
        />
      ) : value.trim() ? (
        <div className="mt-3 rounded-xl border border-white/8 bg-white/[0.03] p-4">
          <MarkdownContent content={value} />
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-6 text-sm text-white/50">
          {previewEmptyMessage}
        </div>
      )}
    </div>
  );
};
