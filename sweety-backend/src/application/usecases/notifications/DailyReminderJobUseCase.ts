import { IUserRepository } from '../../interfaces/IUserRepository';
import { IReadingRepository } from '../../interfaces/IReadingRepository';
import { INotificationRepository } from '../../interfaces/INotificationRepository';
import { Logger } from '../../../shared/logger';

export interface DailyReminderJobResult {
  usersChecked: number;
  remindersCreated: number;
}

export class DailyReminderJobUseCase {
  constructor(
    private userRepo: IUserRepository,
    private readingRepo: IReadingRepository,
    private notificationRepo: INotificationRepository
  ) {}

  public async execute(targetDate?: string): Promise<DailyReminderJobResult> {
    const date = targetDate || new Date().toISOString().slice(0, 10);
    Logger.info(`Running Daily Reminder Job for date: ${date}`);

    const users = await this.userRepo.findAll();
    let remindersCreated = 0;

    for (const user of users) {
      try {
        // Fetch readings logged by user on target date
        const readings = await this.readingRepo.findByDateRange(user.id, date, date);

        // Check if user has fewer than 4 readings
        if (readings.length < 4) {
          const existingNotifs = await this.notificationRepo.findByUserId(user.id, 50);

          // Check if a reminder for fewer than 4 readings was already generated today
          const alreadyReminded = existingNotifs.some(
            (n) =>
              n.title === 'Daily Log Incomplete' &&
              new Date(n.created_at).toISOString().slice(0, 10) === date
          );

          if (!alreadyReminded) {
            const missingCount = 4 - readings.length;
            await this.notificationRepo.create({
              user_id: user.id,
              type: 'reminder',
              title: 'Daily Log Incomplete',
              message: `You have logged ${readings.length} of 4 recommended readings today (${missingCount} remaining). Don't forget to track your blood sugar!`,
            });
            remindersCreated++;
            Logger.info(`Reminder created for user ${user.id} (${readings.length}/4 readings logged).`);
          }
        }
      } catch (err) {
        Logger.error(`Error processing reminder for user ${user.id}:`, err);
      }
    }

    Logger.info(`Daily Reminder Job completed: Checked ${users.length} users, created ${remindersCreated} reminders.`);
    return {
      usersChecked: users.length,
      remindersCreated,
    };
  }
}
