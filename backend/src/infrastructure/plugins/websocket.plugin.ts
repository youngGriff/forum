import fp from 'fastify-plugin';
import websocket from '@fastify/websocket';
import { FastifyPluginAsync } from 'fastify';

const plugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(websocket);
};

export const websocketPlugin = fp(plugin, {
  name: 'websocket-plugin',
});
