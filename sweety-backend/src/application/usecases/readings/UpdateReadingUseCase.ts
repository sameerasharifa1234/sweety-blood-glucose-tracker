import { IReadingRepository, UpdateReadingData } from '../../interfaces/IReadingRepository';
import { INotificationRepository } from '../../interfaces/INotificationRepository';
import { ReadingEntity } from '../../../adapters/models/ReadingEntity';
import { NotFoundError, BadRequestError } from '../../../shared/error';
import { redisCache } from '../../../infrastructure/cache/redisCache';

export class UpdateReadingUseCase {
  constructor(
    private readingRepo: IReadingRepository,
    private notificationRepo: INotificationRepository
  ) {}

  public async execute(id: string, userId: string, data: UpdateReadingData): Promise<ReadingEntity> {
    if (data.glucose_value !== undefined) {
      if (isNaN(data.glucose_value) || data.glucose_value < 20 || data.glucose_value > 600) {
        throw new BadRequestError('Glucose value must be between 20 and 600 mg/dL.');
      }
    }

    const updated = await this.readingRepo.update(id, userId, data);
    if (!updated) {
      throw new NotFoundError('Reading not found or could not be updated.');
    }

    // If updated value is out of range, optionally notify
    if (data.glucose_value !== undefined) {
      if (data.glucose_value < 70) {
        await this.notificationRepo.create({
          user_id: userId,
          type: 'warning',
          title: 'Low Sugar Alert (Updated)',
          message: `Your updated reading was ${data.glucose_value} mg/dL on ${updated.reading_date}. Please recheck if needed.`,
        });
      } else if (data.glucose_value > 180) {
        await this.notificationRepo.create({
          user_id: userId,
          type: 'alert',
          title: 'High Sugar Alert (Updated)',
          message: `Your updated reading was ${data.glucose_value} mg/dL on ${updated.reading_date}.`,
        });
      }
    }

    // Clear cached report results for this user
    await redisCache.clearUserReports(userId);

    return updated;
  }
}
