import { IReadingRepository, ReadingFilterOptions, PaginatedReadings } from '../../interfaces/IReadingRepository';

export class GetReadingsUseCase {
  constructor(private readingRepo: IReadingRepository) {}

  public async execute(userId: string, filters: ReadingFilterOptions): Promise<PaginatedReadings> {
    return this.readingRepo.findPaginated(userId, filters);
  }
}
