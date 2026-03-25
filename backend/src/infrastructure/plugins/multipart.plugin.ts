import { FastifyInstance } from 'fastify';
import fastifyMultipart from '@fastify/multipart';
import fastifyPlugin from 'fastify-plugin';

export const multipartPlugin = fastifyPlugin(async (app: FastifyInstance) => {
    await app.register(fastifyMultipart, {});
});
