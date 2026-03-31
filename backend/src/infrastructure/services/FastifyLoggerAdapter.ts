import type { FastifyBaseLogger } from 'fastify';
import type { ILogger } from '../../domain/services/ILogger.js';

export class FastifyLoggerAdapter implements ILogger {
  constructor(private readonly logger: FastifyBaseLogger) {}

  info(message: string, meta?: Record<string, unknown>): void {
    if (meta) {
      this.logger.info(meta, message);
      return;
    }

    this.logger.info(message);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    if (meta) {
      this.logger.warn(meta, message);
      return;
    }

    this.logger.warn(message);
  }

  error(message: string, meta?: Record<string, unknown>): void {
    if (meta) {
      this.logger.error(meta, message);
      return;
    }

    this.logger.error(message);
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    if (meta) {
      this.logger.debug(meta, message);
      return;
    }

    this.logger.debug(message);
  }
}
