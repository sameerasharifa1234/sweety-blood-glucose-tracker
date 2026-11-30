import { Repository } from 'typeorm';
import { AppDataSource } from '../../infrastructure/database';
import { ReadingEntity } from '../models/ReadingEntity';
import {
  IReadingRepository,
  ReadingFilterOptions,
  PaginatedReadings,
  CreateReadingData,
  UpdateReadingData,
} from '../../application/interfaces/IReadingRepository';

export class TypeOrmReadingRepository implements IReadingRepository {
  private repo: Repository<ReadingEntity>;

  constructor() {
    this.repo = AppDataSource.getRepository(ReadingEntity);
  }

  private transform(reading: ReadingEntity): ReadingEntity {
    if (reading && typeof reading.glucose_value === 'string') {
      reading.glucose_value = parseFloat(reading.glucose_value);
    }
    return reading;
  }

  public async findById(id: string, userId: string): Promise<ReadingEntity | null> {
    const reading = await this.repo.findOne({ where: { id, user_id: userId } });
    return reading ? this.transform(reading) : null;
  }

  public async create(data: CreateReadingData): Promise<ReadingEntity> {
    const reading = this.repo.create({
      user_id: data.user_id,
      glucose_value: data.glucose_value,
      unit: data.unit || 'mg/dL',
      time_slot: data.time_slot,
      reading_date: data.reading_date,
      notes: data.notes || null,
    });
    const saved = await this.repo.save(reading);
    return this.transform(saved);
  }

  public async update(id: string, userId: string, data: UpdateReadingData): Promise<ReadingEntity | null> {
    const reading = await this.findById(id, userId);
    if (!reading) return null;

    if (data.glucose_value !== undefined) reading.glucose_value = data.glucose_value;
    if (data.unit !== undefined) reading.unit = data.unit;
    if (data.time_slot !== undefined) reading.time_slot = data.time_slot;
    if (data.reading_date !== undefined) reading.reading_date = data.reading_date;
    if (data.notes !== undefined) reading.notes = data.notes;

    const updated = await this.repo.save(reading);
    return this.transform(updated);
  }

  public async delete(id: string, userId: string): Promise<boolean> {
    const result = await this.repo.delete({ id, user_id: userId });
    return (result.affected ?? 0) > 0;
  }

  public async findPaginated(userId: string, options: ReadingFilterOptions): Promise<PaginatedReadings> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.max(1, Math.min(100, options.limit || 5));
    const skip = (page - 1) * limit;

    const query = this.repo.createQueryBuilder('reading')
      .where('reading.user_id = :userId', { userId });

    if (options.timeSlot && options.timeSlot !== 'All Time Slots') {
      query.andWhere('reading.time_slot = :timeSlot', { timeSlot: options.timeSlot });
    }

    if (options.date) {
      query.andWhere('reading.reading_date = :date', { date: options.date });
    }

    if (options.search) {
      query.andWhere(
        '(CAST(reading.reading_date AS TEXT) ILIKE :search OR reading.time_slot ILIKE :search)',
        { search: `%${options.search}%` }
      );
    }

    query.orderBy('reading.reading_date', 'DESC')
      .addOrderBy('reading.created_at', 'DESC')
      .skip(skip)
      .take(limit);

    const [items, total] = await query.getManyAndCount();
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      readings: items.map((r) => this.transform(r)),
      total,
      page,
      totalPages,
    };
  }

  public async findByDateRange(userId: string, startDate: string, endDate: string): Promise<ReadingEntity[]> {
    const items = await this.repo.createQueryBuilder('reading')
      .where('reading.user_id = :userId', { userId })
      .andWhere('reading.reading_date >= :startDate AND reading.reading_date <= :endDate', { startDate, endDate })
      .orderBy('reading.reading_date', 'ASC')
      .addOrderBy('reading.created_at', 'ASC')
      .getMany();

    return items.map((r) => this.transform(r));
  }

  public async findByMonth(userId: string, year: number, month: number): Promise<ReadingEntity[]> {
    const paddedMonth = month.toString().padStart(2, '0');
    const lastDay = new Date(year, month, 0).getDate();
    const startDate = `${year}-${paddedMonth}-01`;
    const endDate = `${year}-${paddedMonth}-${lastDay}`;
    return this.findByDateRange(userId, startDate, endDate);
  }

  public async getRecent(userId: string, limit: number = 5): Promise<ReadingEntity[]> {
    const items = await this.repo.createQueryBuilder('reading')
      .where('reading.user_id = :userId', { userId })
      .orderBy('reading.reading_date', 'DESC')
      .addOrderBy('reading.created_at', 'DESC')
      .take(limit)
      .getMany();

    return items.map((r) => this.transform(r));
  }

  public async getAll(userId: string): Promise<ReadingEntity[]> {
    const items = await this.repo.createQueryBuilder('reading')
      .where('reading.user_id = :userId', { userId })
      .orderBy('reading.reading_date', 'ASC')
      .addOrderBy('reading.created_at', 'ASC')
      .getMany();

    return items.map((r) => this.transform(r));
  }
}
