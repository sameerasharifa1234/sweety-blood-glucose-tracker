import { IReadingRepository } from '../../interfaces/IReadingRepository';
import { NotFoundError } from '../../../shared/error';
import { redisCache } from '../../../infrastructure/cache/redisCache';

export class DeleteReadingUseCase {
  constructor(private readingRepo: IReadingRepository) {}

  public async execute(id: string, userId: string): Promise<boolean> {
    const success = await this.readingRepo.delete(id, userId);
    if (!success) {
      throw new NotFoundError('Reading not found or already deleted.');
    }

    // Clear cached report results for this user
    await redisCache.clearUserReports(userId);

    return true;
  }
}
