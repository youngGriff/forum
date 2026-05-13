import { ApplicationError } from './ApplicationError';

const APP_ERROR_TAG = Symbol('AppError');

export class AppError extends Error {
  readonly [APP_ERROR_TAG] = true;

  constructor(
    public readonly code: ApplicationError,
    message: string,
    public readonly meta?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static isAppError(error: unknown): error is AppError {
    return typeof error === 'object' && error !== null && APP_ERROR_TAG in error;
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(ApplicationError.NOT_FOUND, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string, meta?: Record<string, unknown>) {
    super(ApplicationError.FORBIDDEN, message, meta);
  }
}

export class BannedError extends AppError {
  constructor(reason: string, expiresAt: Date | null) {
    super(ApplicationError.USER_BANNED, 'User is banned', { reason, expiresAt });
  }
}

export class ConflictError extends AppError {
  constructor(
    code:
      | ApplicationError.CONFLICT
      | ApplicationError.EMAIL_TAKEN
      | ApplicationError.USERNAME_TAKEN,
    message: string,
  ) {
    super(code, message);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message: string, meta?: Record<string, unknown>) {
    super(ApplicationError.TOO_MANY_REQUESTS, message, meta);
  }
}

export class ValidationError extends AppError {
  constructor(
    code:
      | ApplicationError.VALIDATION_ERROR
      | ApplicationError.THREAD_LOCKED
      | ApplicationError.QUOTED_POST_NOT_IN_THREAD,
    message: string,
  ) {
    super(code, message);
  }
}

export class UnauthorizedError extends AppError {
  constructor(
    code: ApplicationError.UNAUTHORIZED | ApplicationError.INVALID_TOKEN,
    message: string,
  ) {
    super(code, message);
  }
}
