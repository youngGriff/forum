import { PropsWithChildren, useContext, useMemo } from 'react';
import { ValidationTree } from '../../../interfaces/validation-tree.interface.ts';
import { errorValidationStore } from '../../../store/errorValidationStore.ts';
import { FormContext } from '../form-wrapper/form-wrapper.tsx';

interface ValidationWrapperProps {
  path: string[] | string;
}

const toPathSegments = (path: string[] | string): string[] => {
  if (Array.isArray(path)) {
    return path;
  }
  return path.split('.').filter(Boolean);
};

const getNodeByPath = (errors: ValidationTree | null, path: string[] | string): unknown => {
  if (!errors) {
    return null;
  }

  const segments = toPathSegments(path);
  let current: unknown = errors;

  for (const segment of segments) {
    if (!current || typeof current !== 'object' || Array.isArray(current)) {
      return null;
    }
    current = (current as Record<string, unknown>)[segment];
  }

  return current;
};

const getMessagesByPath = (errors: ValidationTree | null, path: string[] | string): string[] => {
  if (!errors) {
    return [];
  }

  const node = getNodeByPath(errors, path);
  if (Array.isArray(node)) {
    return node.map((msg) => String(msg));
  }

  const flatKey = toPathSegments(path).join('.');
  const fallback = (errors as Record<string, unknown>)[flatKey];
  if (Array.isArray(fallback)) {
    return fallback.map((msg) => String(msg));
  }

  return [];
};

export const ValidationWrapper = ({
  children,
  path,
}: PropsWithChildren<ValidationWrapperProps>) => {
  const context = useContext(FormContext);
  if (!context) {
    throw new Error('ValidationWrapper must be used within a FormWrapper');
  }

  const { form, scope } = context;

  const validationErrors = errorValidationStore((state) => state.errorsByScope[scope] ?? null);
  const messages = useMemo(
    () => getMessagesByPath(validationErrors, path),
    [validationErrors, path],
  );

  const newPath = Array.isArray(path) ? path.join('.') : path;
  const localError = form.getFieldState(newPath).error;
  const localMessage = typeof localError?.message === 'string' ? localError.message : null;

  const displayMessage = useMemo(() => {
    const allMessages = [...messages, localMessage].filter(Boolean);
    return allMessages.length > 0 ? allMessages[0] : null;
  }, [messages, localMessage]);

  return (
    <>
      {children}
      {displayMessage ? (
        <p className="mt-1 text-xs text-red-400">{displayMessage}</p>
      ) : (
        <p className="h-4 mt-1"></p>
      )}
    </>
  );
};
