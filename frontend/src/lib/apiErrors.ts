import axios, { AxiosError } from 'axios';

type ApiValidationIssue = {
  instancePath?: string;
  message?: string;
  keyword?: string;
  params?: {
    missingProperty?: string;
    additionalProperty?: string;
  };
};

type ApiErrorPayload = {
  error?: string;
  code?: string;
  meta?: {
    validation?: unknown;
  };
};

type ParsedApiError = {
  formError: string | null;
  fieldErrors: Record<string, string>;
};

export type ApiClientError = Error & {
  name: 'ApiClientError';
  isApiClientError: true;
  status: number | null;
  code: string | null;
  fieldErrors: Record<string, string>;
  cause?: unknown;
};

const parsePathField = (issue: ApiValidationIssue): string | null => {
  if (issue.keyword === 'required' && issue.params?.missingProperty) {
    return issue.params.missingProperty;
  }
  if (issue.keyword === 'additionalProperties' && issue.params?.additionalProperty) {
    return issue.params.additionalProperty;
  }
  const path = issue.instancePath?.trim();
  if (!path) return null;
  const segments = path.split('/').filter(Boolean);
  return segments.length > 0 ? segments[segments.length - 1] : null;
};

const parseValidationIssues = (validation: unknown): Record<string, string> => {
  if (Array.isArray(validation)) {
    const result: Record<string, string> = {};
    for (const rawIssue of validation) {
      const issue = rawIssue as ApiValidationIssue;
      const field = parsePathField(issue);
      if (!field) continue;
      if (!result[field]) {
        result[field] = issue.message ?? 'Invalid value';
      }
    }
    return result;
  }

  if (!validation || typeof validation !== 'object') {
    return {};
  }

  const result: Record<string, string> = {};
  walkValidationTree(validation as Record<string, unknown>, [], result);
  return result;
};

const walkValidationTree = (
  node: Record<string, unknown> | string[],
  path: string[],
  output: Record<string, string>,
) => {
  if (Array.isArray(node)) {
    const key = path.join('.');
    if (key && !output[key]) {
      output[key] = String(node[0] ?? 'Invalid value');
    }
    return;
  }

  for (const [key, value] of Object.entries(node)) {
    if (key === '_root') {
      if (Array.isArray(value) && !output._root) {
        output._root = String(value[0] ?? 'Invalid value');
      }
      continue;
    }
    if (value && typeof value === 'object') {
      walkValidationTree(value as Record<string, unknown> | string[], [...path, key], output);
    }
  }
};

export const isApiClientError = (error: unknown): error is ApiClientError =>
  typeof error === 'object' &&
  error !== null &&
  (error as { isApiClientError?: unknown }).isApiClientError === true;

export const normalizeApiError = (error: unknown): ApiClientError => {
  if (isApiClientError(error)) {
    return error;
  }

  if (!axios.isAxiosError(error)) {
    return toApiClientError({
      message: 'Request failed',
      status: null,
      code: null,
      fieldErrors: {},
      cause: error,
    });
  }

  const axiosError = error as AxiosError<ApiErrorPayload>;
  const payload = axiosError.response?.data;
  if (!payload) {
    return toApiClientError({
      message: 'Network error',
      status: axiosError.response?.status ?? null,
      code: null,
      fieldErrors: {},
      cause: error,
    });
  }

  const fieldErrors = parseValidationIssues(payload.meta?.validation);
  return toApiClientError({
    message: payload.error ?? 'Request failed',
    status: axiosError.response?.status ?? null,
    code: payload.code ?? null,
    fieldErrors,
    cause: error,
  });
};

const toApiClientError = (input: {
  message: string;
  status: number | null;
  code: string | null;
  fieldErrors: Record<string, string>;
  cause?: unknown;
}): ApiClientError => {
  const err = new Error(input.message) as ApiClientError;
  err.name = 'ApiClientError';
  err.isApiClientError = true;
  err.status = input.status;
  err.code = input.code;
  err.fieldErrors = input.fieldErrors;
  err.cause = input.cause;
  return err;
};
