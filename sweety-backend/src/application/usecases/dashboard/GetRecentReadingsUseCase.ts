import { IReadingRepository } from '../../interfaces/IReadingRepository';
import { ReadingEntity } from '../../../adapters/models/ReadingEntity';

export class GetRecentReadingsUseCase {
  constructor(private readingRepo: IReadingRepository) {}

  public async execute(userId: string, limit: number = 5): Promise<ReadingEntity[]> {
    return this.readingRepo.getRecent(userId, limit);
  }
}
