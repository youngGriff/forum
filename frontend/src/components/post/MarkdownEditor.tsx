import React, {
  DragEvent,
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
  ImagePlus,
  Italic,
  Link2,
  List,
  LoaderCircle,
  MessageSquareQuote,
  PencilLine,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { MarkdownContent } from './MarkdownContent';
import { getMentionSuggestions } from '../../api/users.api';
import { PublicUser } from '../../api/types';
import { normalizeApiError } from '../../lib/apiErrors';

type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  textareaRef?: React.MutableRefObject<HTMLTextAreaElement | null>;
  previewEmptyMessage?: string;
  className?: string;
  minHeightClassName?: string;
  onUploadImage?: (file: File) => Promise<{ markdown: string }>;
  uploadButtonLabel?: string;
};

type MentionContext = {
  query: string;
  start: number;
  end: number;
};

const mentionContextPattern = /(^|[\s(>])@([A-Za-z0-9_]{1,50})$/;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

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

const insertAtSelection = (input: {
  textarea: HTMLTextAreaElement;
  currentValue: string;
  insertion: string;
}) => {
  const { textarea, currentValue, insertion } = input;
  const start = textarea.selectionStart ?? currentValue.length;
  const end = textarea.selectionEnd ?? currentValue.length;
  const nextValue = `${currentValue.slice(0, start)}${insertion}${currentValue.slice(end)}`;
  const nextCaret = start + insertion.length;

  return {
    value: nextValue,
    selectionStart: nextCaret,
    selectionEnd: nextCaret,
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

const isImageFile = (file: File) => ALLOWED_IMAGE_TYPES.includes(file.type);

export const MarkdownEditor = ({
  value,
  onChange,
  placeholder,
  disabled,
  textareaRef,
  previewEmptyMessage = 'Nothing to preview yet.',
  className = '',
  minHeightClassName = 'min-h-32',
  onUploadImage,
  uploadButtonLabel = 'Image',
}: MarkdownEditorProps) => {
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [mentionContext, setMentionContext] = useState<MentionContext | null>(null);
  const [mentionSuggestions, setMentionSuggestions] = useState<PublicUser[]>([]);
  const [isMentionLoading, setIsMentionLoading] = useState(false);
  const [activeMentionIndex, setActiveMentionIndex] = useState(0);
  const [isDragActive, setIsDragActive] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const dragDepthRef = useRef(0);
  const valueRef = useRef(value);
  const internalTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const markerRef = useRef<HTMLSpanElement | null>(null);
  const mentionDropdownRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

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
    const nextValue = `${valueRef.current.slice(0, mentionContext.start)}${replacement}${valueRef.current.slice(mentionContext.end)}`;
    const nextCaret = mentionContext.start + replacement.length;

    onChange(nextValue);
    closeMentionSuggestions();
    setMode('write');

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(nextCaret, nextCaret);
    });
  };

  const insertUploadedMarkdown = useCallback(
    (markdown: string) => {
      const textarea = getTextareaElement();
      if (!textarea) {
        onChange(`${valueRef.current.trimEnd()}\n${markdown}\n`);
        return;
      }

      const start = textarea.selectionStart ?? valueRef.current.length;
      const end = textarea.selectionEnd ?? valueRef.current.length;
      const prefix =
        start > 0 && valueRef.current[start - 1] !== '\n' ? '\n' : '';
      const suffix =
        end < valueRef.current.length ? (valueRef.current[end] !== '\n' ? '\n' : '') : '\n';
      const next = insertAtSelection({
        textarea,
        currentValue: valueRef.current,
        insertion: `${prefix}${markdown}${suffix}`,
      });

      onChange(next.value);
      setMode('write');
      requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(next.selectionStart, next.selectionEnd);
      });
    },
    [onChange, textareaRef],
  );

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      if (!onUploadImage || disabled) {
        return;
      }

      const imageFiles = Array.from(files).filter(isImageFile);
      if (imageFiles.length === 0) {
        setUploadError('Drop or choose a JPG, PNG, WEBP, or GIF image.');
        return;
      }

      setUploadError(null);
      setIsUploadingImage(true);

      try {
        for (const file of imageFiles) {
          const result = await onUploadImage(file);
          insertUploadedMarkdown(result.markdown);
        }
      } catch (error) {
        setUploadError(normalizeApiError(error).message);
      } finally {
        setIsUploadingImage(false);
      }
    },
    [disabled, insertUploadedMarkdown, onUploadImage],
  );

  const openFilePicker = () => {
    if (!onUploadImage || disabled || isUploadingImage) {
      return;
    }

    fileInputRef.current?.click();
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

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!onUploadImage || disabled || !event.dataTransfer.types.includes('Files')) {
      return;
    }

    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragActive(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!onUploadImage || disabled) {
      return;
    }

    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!onUploadImage || disabled) {
      return;
    }

    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragActive(false);
    }
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    if (!onUploadImage || disabled) {
      return;
    }

    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragActive(false);
    await handleFiles(event.dataTransfer.files);
  };

  return (
    <div className={`rounded-2xl border border-white/10 bg-black/15 p-2 ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(',')}
        className="hidden"
        onChange={async (event) => {
          const files = event.target.files;
          if (!files) {
            return;
          }
          await handleFiles(files);
          event.target.value = '';
        }}
      />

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

        {onUploadImage ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled || isUploadingImage}
            onClick={openFilePicker}
            title={uploadButtonLabel}
          >
            {isUploadingImage ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            <span className="hidden sm:inline">{uploadButtonLabel}</span>
          </Button>
        ) : null}
      </div>

      {mode === 'write' ? (
        <div
          className="relative mt-3"
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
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
                textareaRef.current = node;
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

          {isDragActive && onUploadImage ? (
            <div className="pointer-events-none absolute inset-2 z-10 flex items-center justify-center rounded-2xl border border-dashed border-cyan-300/45 bg-cyan-400/10 text-sm font-medium text-cyan-100 backdrop-blur-sm">
              Drop image files to upload and insert them inline.
            </div>
          ) : null}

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

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-white/45">
        <p>
          {onUploadImage
            ? 'Markdown + mentions supported. Drag images in or use the image button for inline embeds.'
            : 'Markdown + mentions supported.'}
        </p>
        {isUploadingImage ? <p className="text-cyan-100">Uploading image...</p> : null}
      </div>
      {uploadError ? <p className="mt-2 px-1 text-sm text-red-400">{uploadError}</p> : null}
    </div>
  );
};
