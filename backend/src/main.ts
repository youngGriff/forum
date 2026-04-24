import { sql } from 'drizzle-orm';
import { env } from './infrastructure/config/env';
import { createApp } from './bootstrap/createApp';
import { registerPlugins } from './bootstrap/registerPlugins';
import { createInfrastructure } from './bootstrap/createInfrastructure';
import { createUseCases } from './bootstrap/createUseCases';
import { registerRoutes } from './bootstrap/registerRoutes';

const app = createApp();
const infra = createInfrastructure(env.databaseUrl, app.log);
const useCases = createUseCases(infra, { frontendUrl: env.frontendUrl });

app.get('/health', async (_request, reply) => {
  const uptime = process.uptime();
  try {
    await infra.db.execute(sql`select 1`);
    return { status: 'ok', db: 'ok', uptime };
  } catch {
    return reply.code(503).send({ status: 'error', db: 'error', uptime });
  }
});

const start = async () => {
  try {
    if (infra.services.fileStorage.ensureBucketExists && env.storage.ensureBucketOnBoot) {
      app.log.info(
        {
          provider: env.storage.provider,
          bucket: env.storage.bucket,
        },
        'Ensuring file storage bucket exists',
      );
      await infra.services.fileStorage.ensureBucketExists();
    }

    await registerPlugins(app, infra);
    await registerRoutes(app, useCases, infra);
    await app.listen({ port: env.port, host: '0.0.0.0' });
    app.log.info({ port: env.port, env: env.nodeEnv }, 'Backend started');
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
