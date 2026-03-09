import postgres from 'postgres';
import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from './schema';

export type Db = PostgresJsDatabase<typeof schema>;

export const createDb = (connectionString: string): Db => {
  const client = postgres(connectionString, { max: 10 });
  return drizzle(client, { schema });
};
