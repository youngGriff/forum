import postgres from 'postgres';
import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { FastifyBaseLogger } from 'fastify';
import * as schema from './schema';
import { formatSqlLogLine, formatSqlQuery } from './sqlLogging';

export type Db = PostgresJsDatabase<typeof schema>;

type CreateDbOptions = {
  logger?: FastifyBaseLogger;
  logQueries?: boolean;
};

export const createDb = (connectionString: string, options: CreateDbOptions = {}): Db => {
  const client = postgres(connectionString, {
    max: 10,
    debug: options.logQueries
      ? (connection, query, parameters) => {
          const sqlLogLine = formatSqlLogLine(connection, query, parameters);
          options.logger?.debug(
            {
              connection,
              sql: formatSqlQuery(query),
              parameters,
            },
            sqlLogLine,
          );
        }
      : false,
  });
  return drizzle(client, { schema });
};
