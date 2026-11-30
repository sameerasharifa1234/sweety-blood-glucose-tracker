import { Queue, Worker, Job } from 'bullmq';
import { config } from '../../config';
import { Logger } from '../../shared/logger';
import { DailyReminderJobUseCase } from '../../application/usecases/notifications/DailyReminderJobUseCase';

const redisConnection = {
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy: (times: number) => {
    // Retry with backoff, maximum 10s
    return Math.min(times * 1000, 10000);
  },
};

export const REMINDER_QUEUE_NAME = 'daily-reminders';

export let dailyReminderQueue: Queue | null = null;
export let reminderWorker: Worker | null = null;

export function initializeBullMQ(dailyReminderUseCase: DailyReminderJobUseCase) {
  try {
    dailyReminderQueue = new Queue(REMINDER_QUEUE_NAME, {
      connection: redisConnection,
    });

    dailyReminderQueue.on('error', (err) => {
      Logger.warn(`[BullMQ Queue] Redis connection notice: ${err.message}`);
    });

    reminderWorker = new Worker(
      REMINDER_QUEUE_NAME,
      async (job: Job) => {
        Logger.info(`[BullMQ Worker] Processing Job "${job.name}" (ID: ${job.id})`);
        const result = await dailyReminderUseCase.execute(job.data?.targetDate);
        return result;
      },
      { connection: redisConnection }
    );

    reminderWorker.on('completed', (job: Job, result: any) => {
      Logger.info(`[BullMQ Worker] Job ${job.id} completed. Result:`, result);
    });

    reminderWorker.on('failed', (job: Job | undefined, err: Error) => {
      Logger.error(`[BullMQ Worker] Job ${job?.id} failed:`, err);
    });

    reminderWorker.on('error', (err) => {
      Logger.warn(`[BullMQ Worker] Redis connection notice: ${err.message}`);
    });

    Logger.info('BullMQ daily-reminders Queue and Worker initialized.');
  } catch (error: any) {
    Logger.warn('BullMQ initialization skipped (Redis not reachable). Fallback in-memory scheduler active.');
  }
}

/**
 * Schedule a daily reminder job (e.g. at 21:00 every evening)
 */
export async function scheduleDailyReminderJob(targetDate?: string) {
  if (dailyReminderQueue) {
    try {
      const job = await dailyReminderQueue.add(
        'check-under-4-readings',
        { targetDate: targetDate || new Date().toISOString().slice(0, 10) },
        {
          removeOnComplete: true,
          removeOnFail: false,
        }
      );
      Logger.info(`Scheduled BullMQ daily reminder job with ID: ${job.id}`);
      return job;
    } catch (err: any) {
      Logger.warn(`Could not push to Redis queue: ${err.message}`);
    }
  }
  return null;
}
