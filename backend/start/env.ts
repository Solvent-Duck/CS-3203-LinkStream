/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // App
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),

  // Session
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),

  /*
   * Database.
   * Development and tests default to SQLite. Production defaults to PostgreSQL.
   * Prefer DATABASE_URL (Railway injects this). Discrete DB_* vars are the fallback.
   */
  DB_CONNECTION: Env.schema.enum.optional(['sqlite', 'pg'] as const),
  DATABASE_URL: Env.schema.string.optional(),
  DB_HOST: Env.schema.string.optional(),
  DB_PORT: Env.schema.number.optional(),
  DB_USER: Env.schema.string.optional(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string.optional(),
  DB_SSL: Env.schema.boolean.optional(),

  /*
   * Comma-separated browser origins for production CORS.
   * https://project-wwc99.vercel.app is always allowed in addition to this list.
   */
  CORS_ORIGIN: Env.schema.string.optional(),

  // Web portal that unknown go/ shortcuts fall back to.
  // Defaults to http://localhost:3000, or the Vercel app in production.
  FRONTEND_URL: Env.schema.string.optional({ format: 'url', tld: false }),
})
