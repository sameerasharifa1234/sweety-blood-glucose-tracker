import { IReadingRepository } from '../../interfaces/IReadingRepository';
import { ReadingEntity } from '../../../adapters/models/ReadingEntity';
import { NotFoundError } from '../../../shared/error';

export class GetReadingByIdUseCase {
  constructor(private readingRepo: IReadingRepository) {}

  public async execute(id: string, userId: string): Promise<ReadingEntity> {
    const reading = await this.readingRepo.findById(id, userId);
    if (!reading) {
      throw new NotFoundError('Reading not found.');
    }
    return reading;
  }
}
