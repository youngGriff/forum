import React, {
  KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
import { getMentionSuggestions } from '../../api/users.api';
import { PublicUser } from '../../api/types';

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

type MentionContext = {
  query: string;
  start: number;
  end: number;
};

const mentionContextPattern = /(^|[\s(>])@([A-Za-z0-9_]{1,50})$/;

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

const getMentionContext = (value: string, caret: number): MentionContext | null => {
  const beforeCaret = value.slice(0, caret);
  const match = beforeCaret.match(mentionContextPattern);

  if (!match) {
    return null;
  }

  const query = match[2] ?? '';
  const start = caret - query.length - 1;

  return {
    query,
    start,
    end: caret,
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
  const [mentionContext, setMentionContext] = useState<MentionContext | null>(null);
  const [mentionSuggestions, setMentionSuggestions] = useState<PublicUser[]>([]);
  const [isMentionLoading, setIsMentionLoading] = useState(false);
  const [activeMentionIndex, setActiveMentionIndex] = useState(0);
  const requestIdRef = useRef(0);
  const internalTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const markerRef = useRef<HTMLSpanElement | null>(null);
  const mentionDropdownRef = useRef<HTMLDivElement | null>(null);

  const getTextareaElement = () => textareaRef?.current ?? internalTextareaRef.current;
  const syncMentionDropdownPosition = useCallback(() => {
    const textarea = getTextareaElement();
    const mirror = mirrorRef.current;
    const marker = markerRef.current;
    const dropdown = mentionDropdownRef.current;
    const shouldShowDropdown =
      mode === 'write' &&
      Boolean(mentionContext) &&
      (isMentionLoading || mentionSuggestions.length > 0) &&
      Boolean(textarea) &&
      Boolean(mirror) &&
      Boolean(marker) &&
      Boolean(dropdown);

    if (!shouldShowDropdown || !textarea || !mirror || !marker || !dropdown || !mentionContext) {
      return;
    }

    const style = window.getComputedStyle(textarea);
    const lineHeight = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.5;

    Object.assign(mirror.style, {
      width: `${textarea.clientWidth}px`,
      padding: style.padding,
      borderWidth: style.borderWidth,
      borderStyle: style.borderStyle,
      borderColor: 'transparent',
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      fontStyle: style.fontStyle,
      letterSpacing: style.letterSpacing,
      lineHeight: style.lineHeight,
      textTransform: style.textTransform,
      textIndent: style.textIndent,
      boxSizing: style.boxSizing,
      tabSize: style.tabSize,
      whiteSpace: 'pre-wrap',
      overflowWrap: 'break-word',
      wordBreak: 'break-word',
    });

    const nextTop = Math.max(8, marker.offsetTop - textarea.scrollTop + lineHeight + 8);
    const nextLeft = Math.max(8, marker.offsetLeft - textarea.scrollLeft);

    dropdown.style.top = `${nextTop}px`;
    dropdown.style.left = `${nextLeft}px`;
  }, [isMentionLoading, mentionContext, mentionSuggestions.length, mode, textareaRef]);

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
    const textarea = getTextareaElement();
    if (!textarea || disabled) {
      return;
    }
    const next = transform(textarea);

    onChange(next.value);
    setMode('write');

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(next.selectionStart, next.selectionEnd);
    });
  };

  useEffect(() => {
    const query = mentionContext?.query.trim() ?? '';

    if (query.length < 2 || disabled) {
      setMentionSuggestions([]);
      setIsMentionLoading(false);
      setActiveMentionIndex(0);
      return;
    }

    const nextRequestId = requestIdRef.current + 1;
    requestIdRef.current = nextRequestId;
    setIsMentionLoading(true);

    const timeoutId = window.setTimeout(async () => {
      try {
        const result = await getMentionSuggestions(query, 5);
        if (requestIdRef.current !== nextRequestId) {
          return;
        }
        setMentionSuggestions(result.data);
        setActiveMentionIndex(0);
      } catch {
        if (requestIdRef.current !== nextRequestId) {
          return;
        }
        setMentionSuggestions([]);
      } finally {
        if (requestIdRef.current === nextRequestId) {
          setIsMentionLoading(false);
        }
      }
    }, 150);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [disabled, mentionContext]);

  useLayoutEffect(() => {
    syncMentionDropdownPosition();
  }, [syncMentionDropdownPosition, value]);

  useEffect(() => {
    const textarea = getTextareaElement();
    if (!textarea || mode !== 'write' || !mentionContext) {
      return;
    }

    const handleScroll = () => {
      syncMentionDropdownPosition();
    };

    textarea.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleScroll);

    return () => {
      textarea.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [mentionContext, mode, syncMentionDropdownPosition]);

  const closeMentionSuggestions = () => {
    setMentionContext(null);
    setMentionSuggestions([]);
    setIsMentionLoading(false);
    setActiveMentionIndex(0);
  };

  const syncMentionContext = (textarea: HTMLTextAreaElement, nextValue: string) => {
    const caret = textarea.selectionStart ?? 0;
    const nextContext = getMentionContext(nextValue, caret);
    setMentionContext(nextContext);
    if (!nextContext) {
      setMentionSuggestions([]);
      setActiveMentionIndex(0);
    }
  };

  const selectMention = (user: PublicUser) => {
    const textarea = getTextareaElement();
    if (!textarea || !mentionContext) {
      return;
    }
    const replacement = `@${user.username} `;
    const nextValue = `${value.slice(0, mentionContext.start)}${replacement}${value.slice(mentionContext.end)}`;
    const nextCaret = mentionContext.start + replacement.length;

    onChange(nextValue);
    closeMentionSuggestions();
    setMode('write');

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(nextCaret, nextCaret);
    });
  };

  const handleTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionSuggestions.length === 0) {
      if (event.key === 'Escape' && mentionContext) {
        closeMentionSuggestions();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveMentionIndex((current) => (current + 1) % mentionSuggestions.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveMentionIndex((current) =>
        current === 0 ? mentionSuggestions.length - 1 : current - 1,
      );
      return;
    }

    if (event.key === 'Enter' || event.key === 'Tab') {
      const selected = mentionSuggestions[activeMentionIndex];
      if (!selected) {
        return;
      }
      event.preventDefault();
      selectMention(selected);
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      closeMentionSuggestions();
    }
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
        <div className="relative mt-3">
          {mentionContext ? (
            <div
              ref={mirrorRef}
              aria-hidden="true"
              className={`pointer-events-none absolute left-0 top-0 -z-10 overflow-hidden whitespace-pre-wrap break-words opacity-0 ${minHeightClassName}`}
            >
              {value.slice(0, mentionContext.end)}
              <span ref={markerRef} className="inline-block h-5 w-px align-baseline">
                &#8203;
              </span>
            </div>
          ) : null}
          <Textarea
            ref={(node) => {
              internalTextareaRef.current = node;
              if (textareaRef) {
                (textareaRef as React.MutableRefObject<HTMLTextAreaElement | null>).current = node;
              }
            }}
            className={`resize-y border-0 bg-transparent px-2 focus-visible:ring-0 ${minHeightClassName}`}
            value={value}
            onChange={(event) => {
              const nextValue = event.target.value;
              onChange(nextValue);
              syncMentionContext(event.target, nextValue);
            }}
            onKeyDown={handleTextareaKeyDown}
            onClick={(event) => syncMentionContext(event.currentTarget, event.currentTarget.value)}
            onKeyUp={(event) => syncMentionContext(event.currentTarget, event.currentTarget.value)}
            onBlur={() => {
              window.setTimeout(() => closeMentionSuggestions(), 120);
            }}
            placeholder={placeholder}
            disabled={disabled}
          />

          {(isMentionLoading || mentionSuggestions.length > 0) && mode === 'write' ? (
            <div
              ref={mentionDropdownRef}
              className="absolute z-20 mt-2 w-72 max-w-[calc(100%-1rem)] rounded-xl border border-white/10 bg-[#11161d] p-2 shadow-2xl"
              style={{ top: 8, left: 8 }}
            >
              {isMentionLoading ? (
                <p className="px-3 py-2 text-sm text-white/55">Looking up members...</p>
              ) : (
                <div className="space-y-1">
                  {mentionSuggestions.map((user, index) => (
                    <button
                      key={user.id}
                      type="button"
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                        index === activeMentionIndex
                          ? 'bg-cyan-400/10 text-cyan-100'
                          : 'text-white/80 hover:bg-white/[0.05]'
                      }`}
                      onMouseDown={(event) => {
                        event.preventDefault();
                        selectMention(user);
                      }}
                    >
                      <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-white/5 text-xs font-semibold text-cyan-200">
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.username}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          user.username[0].toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">@{user.username}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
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
