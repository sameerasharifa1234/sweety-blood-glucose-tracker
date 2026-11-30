import { IReadingRepository } from '../../interfaces/IReadingRepository';
import { INotificationRepository } from '../../interfaces/INotificationRepository';
import { ReadingEntity } from '../../../adapters/models/ReadingEntity';
import { BadRequestError } from '../../../shared/error';
import { redisCache } from '../../../infrastructure/cache/redisCache';

export interface CreateReadingDTO {
  userId: string;
  glucose_value: number;
  unit?: string;
  time_slot: string;
  reading_date: string;
  notes?: string | null;
}

export class CreateReadingUseCase {
  constructor(
    private readingRepo: IReadingRepository,
    private notificationRepo: INotificationRepository
  ) {}

  public async execute(dto: CreateReadingDTO): Promise<ReadingEntity> {
    const { userId, glucose_value, unit, time_slot, reading_date, notes } = dto;

    if (!userId) {
      throw new BadRequestError('User ID is required.');
    }
    if (glucose_value === undefined || glucose_value === null || isNaN(glucose_value)) {
      throw new BadRequestError('A valid glucose value is required.');
    }
    if (glucose_value < 20 || glucose_value > 600) {
      throw new BadRequestError('Glucose value must be between 20 and 600 mg/dL.');
    }
    if (!time_slot) {
      throw new BadRequestError('Time slot is required.');
    }
    if (!reading_date) {
      throw new BadRequestError('Reading date is required.');
    }

    const reading = await this.readingRepo.create({
      user_id: userId,
      glucose_value,
      unit: unit || 'mg/dL',
      time_slot,
      reading_date,
      notes: notes || null,
    });

    // Business Rule 1: Check for critical or high blood glucose levels and auto-generate health alerts
    if (glucose_value < 70) {
      await this.notificationRepo.create({
        user_id: userId,
        type: 'warning',
        title: 'Low Sugar Alert',
        message: `Your reading was ${glucose_value} mg/dL on ${reading_date} (${time_slot}). Take 15g fast-acting carbs (juice/candy) & retest in 15 mins.`,
      });
    } else if (glucose_value > 180) {
      await this.notificationRepo.create({
        user_id: userId,
        type: 'alert',
        title: 'High Sugar Alert',
        message: `Your reading was ${glucose_value} mg/dL on ${reading_date} (${time_slot}). Stay hydrated and follow your clinician guidance.`,
      });
    }

    // Business Rule 2: Auto-resolve any pending reminders for this time slot
    try {
      const existingNotifs = await this.notificationRepo.findByUserId(userId, 20);
      for (const n of existingNotifs) {
        if (!n.is_read && n.type === 'reminder' && n.message.toLowerCase().includes(time_slot.toLowerCase())) {
          await this.notificationRepo.markAsRead(n.id, userId);
        }
      }
    } catch {}

    // Business Rule 3: Clear any cached reports in Redis for this user
    await redisCache.clearUserReports(userId);

    return reading;
  }
}
