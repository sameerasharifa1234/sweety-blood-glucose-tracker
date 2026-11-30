import dotenv from 'dotenv';
import { AppConfig, defaultConfig } from './default';

dotenv.config();

export const config: AppConfig = {
  env: process.env.NODE_ENV || defaultConfig.env,
  port: process.env.PORT ? parseInt(process.env.PORT, 10) : defaultConfig.port,
  jwtSecret: process.env.JWT_SECRET || defaultConfig.jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || defaultConfig.jwtExpiresIn,
  databaseUrl: process.env.DATABASE_URL,
  db: {
    host: process.env.DB_HOST || defaultConfig.db.host,
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : defaultConfig.db.port,
    username: process.env.DB_USER || defaultConfig.db.username,
    password: process.env.DB_PASSWORD || defaultConfig.db.password,
    database: process.env.DB_NAME || defaultConfig.db.database,
    ssl: process.env.DB_SSL === 'true' || process.env.NODE_ENV === 'production',
  },
  email: {
    host: process.env.SMTP_HOST || defaultConfig.email.host,
    port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : defaultConfig.email.port,
    user: process.env.SMTP_USER || defaultConfig.email.user,
    pass: process.env.SMTP_PASS || defaultConfig.email.pass,
    from: process.env.SMTP_FROM || defaultConfig.email.from,
  },
  corsOrigin: process.env.CORS_ORIGIN || defaultConfig.corsOrigin,
  supabase: {
    url: process.env.SUPABASE_URL || defaultConfig.supabase.url,
    key: process.env.SUPABASE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || defaultConfig.supabase.key,
    bucket: process.env.SUPABASE_BUCKET || defaultConfig.supabase.bucket,
  },
  redis: {
    host: process.env.REDIS_HOST || defaultConfig.redis.host,
    port: process.env.REDIS_PORT ? parseInt(process.env.REDIS_PORT, 10) : defaultConfig.redis.port,
    password: process.env.REDIS_PASSWORD || undefined,
  },
};

export * from './default';
