import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

// --- View ---
export type AutocompletePopupViewProps<T> = {
  loading: boolean;
  loadingText?: string;
  items: T[];
  activeIndex: number;
  onSelect: (item: T) => void;
  onActiveIndexChange?: (index: number) => void;
  renderItem: (item: T, isActive: boolean) => React.ReactNode;
  getItemId: (item: T) => string;
  className?: string;
  style?: React.CSSProperties;
};

const AutocompletePopupViewInner = <T,>(
  {
    loading,
    loadingText = 'Loading...',
    items,
    activeIndex,
    onSelect,
    onActiveIndexChange,
    renderItem,
    getItemId,
    className = '',
    style,
  }: AutocompletePopupViewProps<T>,
  ref: React.Ref<HTMLDivElement>,
) => {
  if (!loading && items.length === 0) {
    return null;
  }

  return (
    <div
      ref={ref}
      className={`absolute z-20 mt-2 w-72 max-w-[calc(100%-1rem)] rounded-xl border border-white/10 bg-[#11161d] p-2 shadow-2xl ${className}`}
      style={style}
    >
      {loading ? (
        <p className="px-3 py-2 text-sm text-white/55">{loadingText}</p>
      ) : (
        <div className="space-y-1">
          {items.map((item, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={getItemId(item)}
                type="button"
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                  isActive
                    ? 'bg-cyan-400/10 text-cyan-100'
                    : 'text-white/80 hover:bg-white/[0.05]'
                }`}
                onMouseEnter={() => onActiveIndexChange?.(index)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  onSelect(item);
                }}
              >
                {renderItem(item, isActive)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const AutocompletePopupView = forwardRef(AutocompletePopupViewInner) as <T>(
  props: AutocompletePopupViewProps<T> & { ref?: React.Ref<HTMLDivElement> },
) => React.ReactElement;

// --- Presenter ---

export type AutocompletePopupRef = {
  domNode: HTMLDivElement | null;
  handleKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => boolean;
};

export type AutocompletePopupProps<T> = {
  query: string;
  fetchData: (query: string) => Promise<T[]>;
  onSelect: (item: T) => void;
  onClose?: () => void;
  renderItem: (item: T, isActive: boolean) => React.ReactNode;
  getItemId: (item: T) => string;
  minQueryLength?: number;
  debounceMs?: number;
  loadingText?: string;
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
};

const AutocompletePopupInner = <T,>(
  {
    query,
    fetchData,
    onSelect,
    onClose,
    renderItem,
    getItemId,
    minQueryLength = 2,
    debounceMs = 150,
    loadingText,
    className,
    style,
    disabled = false,
  }: AutocompletePopupProps<T>,
  ref: React.Ref<AutocompletePopupRef>,
) => {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const domRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);

  useImperativeHandle(ref, () => ({
    get domNode() {
      return domRef.current;
    },
    handleKeyDown(event) {
      if (items.length === 0 || loading) {
        return false;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((current) => (current + 1) % items.length);
        return true;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((current) =>
          current === 0 ? items.length - 1 : current - 1,
        );
        return true;
      }

      if (event.key === 'Enter' || event.key === 'Tab') {
        const selected = items[activeIndex];
        if (selected) {
          event.preventDefault();
          onSelect(selected);
          return true;
        }
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
        return true;
      }

      return false;
    },
  }));

  useEffect(() => {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < minQueryLength || disabled) {
      setItems([]);
      setLoading(false);
      setActiveIndex(0);
      return;
    }

    const nextRequestId = requestIdRef.current + 1;
    requestIdRef.current = nextRequestId;
    setLoading(true);

    const timeoutId = window.setTimeout(async () => {
      try {
        const result = await fetchData(trimmedQuery);
        if (requestIdRef.current !== nextRequestId) {
          return;
        }
        setItems(result);
        setActiveIndex(0);
      } catch {
        if (requestIdRef.current !== nextRequestId) {
          return;
        }
        setItems([]);
      } finally {
        if (requestIdRef.current === nextRequestId) {
          setLoading(false);
        }
      }
    }, debounceMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [query, minQueryLength, debounceMs, fetchData, disabled]);

  return (
    <AutocompletePopupView
      ref={domRef}
      loading={loading}
      loadingText={loadingText}
      items={items}
      activeIndex={activeIndex}
      onActiveIndexChange={setActiveIndex}
      onSelect={onSelect}
      renderItem={renderItem}
      getItemId={getItemId}
      className={className}
      style={style}
    />
  );
};

export const AutocompletePopup = forwardRef(AutocompletePopupInner) as <T>(
  props: AutocompletePopupProps<T> & { ref?: React.Ref<AutocompletePopupRef> },
) => React.ReactElement;

// --- Input Wrapper ---

import { Input } from './input';

export type AutocompleteInputProps<T> = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onSelect' | 'onChange'
> & {
  defaultValue?: string;
  onSelect: (item: T) => void;
  fetchData: (query: string) => Promise<T[]>;
  renderItem: (item: T, isActive: boolean) => React.ReactNode;
  renderValue: (item: T) => string;
  getItemId: (item: T) => string;
  minQueryLength?: number;
  debounceMs?: number;
  loadingText?: string;
  dropdownClassName?: string;
  dropdownStyle?: React.CSSProperties;
};

const AutocompleteInputInner = <T,>(
  {
    onSelect,
    fetchData,
    renderItem,
    renderValue,
    getItemId,
    defaultValue = '',
    minQueryLength = 2,
    debounceMs = 150,
    loadingText,
    dropdownClassName,
    dropdownStyle,
    ...inputProps
  }: AutocompleteInputProps<T>,
  ref: React.Ref<HTMLInputElement>,
) => {
  const [isFocused, setIsFocused] = useState(false);
  const presenterRef = useRef<AutocompletePopupRef | null>(null);
  const [value, setValue] = useState(defaultValue);

  return (
    <div className="relative w-full">
      <Input
        {...inputProps}
        ref={ref}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setIsFocused(true);
        }}
        onFocus={(event) => {
          setIsFocused(true);
          inputProps.onFocus?.(event);
        }}
        onBlur={(event) => {
          window.setTimeout(() => setIsFocused(false), 200);
          inputProps.onBlur?.(event);
        }}
        onKeyDown={(event) => {
          const handled = presenterRef.current?.handleKeyDown(event);
          if (handled) {
            return;
          }
          inputProps.onKeyDown?.(event);
        }}
      />
      {isFocused && value.length >= minQueryLength ? (
        <AutocompletePopup<T>
          ref={presenterRef}
          query={value}
          minQueryLength={minQueryLength}
          debounceMs={debounceMs}
          fetchData={fetchData}
          onSelect={(item) => {
            setValue(renderValue(item));
            onSelect(item);
            setIsFocused(false);
          }}
          onClose={() => setIsFocused(false)}
          renderItem={renderItem}
          getItemId={getItemId}
          loadingText={loadingText}
          className={dropdownClassName}
          style={dropdownStyle}
        />
      ) : null}
    </div>
  );
};

export const AutocompleteInput = forwardRef(AutocompleteInputInner) as <T>(
  props: AutocompleteInputProps<T> & { ref?: React.Ref<HTMLInputElement> },
) => React.ReactElement;
