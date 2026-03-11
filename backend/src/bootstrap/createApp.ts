import Fastify from 'fastify';
import { registerGlobalErrorHandlers } from '../application/errors/globalErrorHandler';

export const createApp = () => {
  const app = Fastify({
    logger: true,
    ajv: {
      customOptions: {
        allErrors: true,
      },
    },
  });

  registerGlobalErrorHandlers(app);
  return app;
};

