import Fastify from 'fastify';
import { registerGlobalErrorHandlers } from '../application/errors/globalErrorHandler';
import { env } from '../infrastructure/config/env';

export const createApp = () => {
  const app = Fastify({
    logger: env.isProduction
      ? {
          level: env.logLevel,
          transport: {
            target: 'pino-roll',
            options: {
              file: './logs/app', // Префікс імені файлу
              frequency: 'daily', // Створювати новий файл щодня (app.YYYYMMDD.log)
              size: '10m', // АБО створювати новий файл, коли поточний досягне 10 МБ
              mkdir: true,
            },
          },
        }
      : {
          level: env.logLevel,
          transport: {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname',
            },
          },
        },
    ajv: {
      customOptions: {
        allErrors: true,
      },
    },
  });

  registerGlobalErrorHandlers(app);
  return app;
};
