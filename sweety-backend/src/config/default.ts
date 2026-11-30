export interface AppConfig {
  env: string;
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  databaseUrl?: string;
  db: {
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
    ssl: boolean;
  };
  email: {
    host: string;
    port: number;
    user: string;
    pass: string;
    from: string;
  };
  corsOrigin: string;
  supabase: {
    url: string;
    key: string;
    bucket: string;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
  };
}

export const defaultConfig: AppConfig = {
  env: 'development',
  port: 5000,
  jwtSecret: 'sweety-super-secret-jwt-key-2026',
  jwtExpiresIn: '100d',
  db: {
    host: 'localhost',
    port: 5432,
    username: 'postgres',
    password: 'postgrespassword',
    database: 'sweety_db',
    ssl: false,
  },
  email: {
    host: 'smtp.gmail.com',
    port: 587,
    user: '',
    pass: '',
    from: 'Sweety Tracker <noreply@sweetytracker.com>',
  },
  corsOrigin: 'http://localhost:3000',
  supabase: {
    url: '',
    key: '',
    bucket: 'avatars',
  },
  redis: {
    host: '127.0.0.1',
    port: 6379,
  },
};
