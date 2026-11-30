import { INotificationRepository } from '../../interfaces/INotificationRepository';
import { IReadingRepository } from '../../interfaces/IReadingRepository';
import { NotificationEntity } from '../../../adapters/models/NotificationEntity';

interface SlotSchedule {
  slot: string;
  triggerHour: number; // 24-hour format
  title: string;
  message: string;
}

const DAILY_SCHEDULE: SlotSchedule[] = [
  {
    slot: 'Morning (Fasting)',
    triggerHour: 9, // Trigger after 9:00 AM if not logged
    title: 'Morning Fasting Reminder',
    message: "You haven't logged your Morning (Fasting) glucose reading for today yet. Take a quick moment to log it.",
  },
  {
    slot: 'After Breakfast',
    triggerHour: 11, // Trigger after 11:00 AM if not logged
    title: 'Breakfast Sugar Reminder',
    message: "Don't forget to record your 2-hour post-breakfast blood sugar level.",
  },
  {
    slot: 'After Lunch',
    triggerHour: 14, // Trigger after 2:00 PM (14:00) if not logged
    title: 'After Lunch Log Reminder',
    message: "Don't forget to record your 2-hour After Lunch blood sugar reading.",
  },
  {
    slot: 'After Dinner',
    triggerHour: 21, // Trigger after 9:00 PM (21:00) if not logged
    title: 'Daily Log Reminder',
    message: "Don't forget to record your 2-hour After Dinner glucose level tonight.",
  },
];

export class GetNotificationsUseCase {
  constructor(
    private notificationRepo: INotificationRepository,
    private readingRepo: IReadingRepository
  ) {}

  public async execute(userId: string, limit: number = 20): Promise<NotificationEntity[]> {
    const today = new Date().toISOString().slice(0, 10);
    const currentHour = new Date().getHours();

    // 1. Fetch today's logged readings for this user
    const todayReadings = await this.readingRepo.findByDateRange(userId, today, today);
    const loggedSlots = new Set(todayReadings.map((r) => r.time_slot));

    // 2. Fetch existing user notifications to avoid duplicate reminders on the same day
    const existingNotifs = await this.notificationRepo.findByUserId(userId, 50);

    // 3. Check each scheduled slot that has passed its trigger hour
    for (const schedule of DAILY_SCHEDULE) {
      if (currentHour >= schedule.triggerHour && !loggedSlots.has(schedule.slot)) {
        const alreadySentToday = existingNotifs.some(
          (n) =>
            n.title === schedule.title &&
            new Date(n.created_at).toISOString().slice(0, 10) === today
        );

        if (!alreadySentToday) {
          await this.notificationRepo.create({
            user_id: userId,
            type: 'reminder',
            title: schedule.title,
            message: schedule.message,
          });
        }
      }
    }

    // 4. Return the latest notifications sorted descending
    return this.notificationRepo.findByUserId(userId, limit);
  }
}
