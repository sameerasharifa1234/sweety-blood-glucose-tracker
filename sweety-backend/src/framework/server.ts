import 'reflect-metadata';
import express, { Express } from 'express';
import cors from 'cors';
import { config } from '../config';
import { connectDatabase } from '../infrastructure/database';
import { requestLogger, errorMiddleware } from './middleware';
import { createApiRouter } from './route';
import { Logger } from '../shared/logger';

export function createApp(): Express {
  const app = express();

  // Security & Middleware
  app.use(
    cors({
      origin: config.corsOrigin === '*' ? true : [config.corsOrigin, 'http://localhost:3000'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(requestLogger);

  // Mount API router
  const apiRouter = createApiRouter();
  app.use('/api', apiRouter);

  // Global Error Handler
  app.use(errorMiddleware);

  return app;
}

export async function startServer(): Promise<void> {
  try {
    Logger.info(`Starting Sweety Tracker backend in ${config.env} mode...`);

    // 1. Initialize DB Connection
    await connectDatabase();

    // 2. Initialize Express Application
    const app = createApp();

    // 3. Start Listening
    const server = app.listen(config.port, () => {
      Logger.info(`Sweety Tracker Backend Server running at http://localhost:${config.port}`);
      Logger.info(`Health check available at http://localhost:${config.port}/api/health`);
    });

    // Graceful Shutdown
    const shutdown = async (signal: string) => {
      Logger.info(`Received ${signal}. Shutting down gracefully...`);
      server.close(() => {
        Logger.info('HTTP server closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    Logger.error('Fatal error during server startup:', error);
    process.exit(1);
  }
}

// Start if executed directly
if (require.main === module) {
  startServer();
}
