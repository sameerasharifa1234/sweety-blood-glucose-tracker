import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from '../config';
import { Logger } from '../shared/logger';
import { UserEntity, ReadingEntity, NotificationEntity, OtpTokenEntity } from '../adapters/models';

const entities = [UserEntity, ReadingEntity, NotificationEntity, OtpTokenEntity];

let dataSourceOptions: DataSourceOptions;

if (config.databaseUrl) {
  dataSourceOptions = {
    type: 'postgres',
    url: config.databaseUrl,
    entities,
    synchronize: config.env === 'development',
    logging: config.env === 'development' ? ['error', 'warn'] : false,
    ssl: config.db.ssl ? { rejectUnauthorized: false } : false,
  };
} else {
  dataSourceOptions = {
    type: 'postgres',
    host: config.db.host,
    port: config.db.port,
    username: config.db.username,
    password: config.db.password,
    database: config.db.database,
    entities,
    synchronize: config.env === 'development',
    logging: config.env === 'development' ? ['error', 'warn'] : false,
    ssl: config.db.ssl ? { rejectUnauthorized: false } : false,
  };
}

export const AppDataSource = new DataSource(dataSourceOptions);

export async function connectDatabase(): Promise<DataSource> {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      Logger.info('Successfully connected to Supabase PostgreSQL Database with TypeORM.');
    }
    return AppDataSource;
  } catch (error) {
    Logger.error('Database connection failed:', error);
    throw error;
  }
}
