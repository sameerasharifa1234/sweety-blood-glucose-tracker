import { ReadingEntity } from '../../adapters/models/ReadingEntity';

export interface ReadingFilterOptions {
  page?: number;
  limit?: number;
  timeSlot?: string;
  date?: string;
  search?: string;
}

export interface PaginatedReadings {
  readings: ReadingEntity[];
  total: number;
  page: number;
  totalPages: number;
}

export interface CreateReadingData {
  user_id: string;
  glucose_value: number;
  unit?: string;
  time_slot: string;
  reading_date: string;
  notes?: string | null;
}

export interface UpdateReadingData {
  glucose_value?: number;
  unit?: string;
  time_slot?: string;
  reading_date?: string;
  notes?: string | null;
}

export interface IReadingRepository {
  findById(id: string, userId: string): Promise<ReadingEntity | null>;
  create(data: CreateReadingData): Promise<ReadingEntity>;
  update(id: string, userId: string, data: UpdateReadingData): Promise<ReadingEntity | null>;
  delete(id: string, userId: string): Promise<boolean>;
  findPaginated(userId: string, options: ReadingFilterOptions): Promise<PaginatedReadings>;
  findByDateRange(userId: string, startDate: string, endDate: string): Promise<ReadingEntity[]>;
  findByMonth(userId: string, year: number, month: number): Promise<ReadingEntity[]>;
  getRecent(userId: string, limit?: number): Promise<ReadingEntity[]>;
  getAll(userId: string): Promise<ReadingEntity[]>;
}
