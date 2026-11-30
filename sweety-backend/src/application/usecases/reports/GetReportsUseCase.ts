import { IReadingRepository } from '../../interfaces/IReadingRepository';
import { ReadingEntity } from '../../../adapters/models/ReadingEntity';
import { redisCache } from '../../../infrastructure/cache/redisCache';
import { Logger } from '../../../shared/logger';

export interface ReportSummary {
  highest: number;
  lowest: number;
  average: number;
  total: number;
  readings: ReadingEntity[];
  trend: { date: string; value: number; timeSlot: string }[];
}

export class GetReportsUseCase {
  constructor(private readingRepo: IReadingRepository) {}

  private calculateSummary(readings: ReadingEntity[]): ReportSummary {
    if (readings.length === 0) {
      return {
        highest: 0,
        lowest: 0,
        average: 0,
        total: 0,
        readings: [],
        trend: [],
      };
    }

    const values = readings.map((r) => r.glucose_value);
    const highest = Math.max(...values);
    const lowest = Math.min(...values);
    const sum = values.reduce((acc, curr) => acc + curr, 0);
    const average = parseFloat((sum / values.length).toFixed(1));

    // Sort descending for display table (latest first)
    const sortedReadings = [...readings].sort((a, b) => {
      if (b.reading_date !== a.reading_date) {
        return b.reading_date.localeCompare(a.reading_date);
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    // Trend points sorted chronologically (earliest to latest)
    const trend = [...readings]
      .sort((a, b) => a.reading_date.localeCompare(b.reading_date))
      .map((r) => ({
        date: r.reading_date,
        value: r.glucose_value,
        timeSlot: r.time_slot,
      }));

    return {
      highest,
      lowest,
      average,
      total: readings.length,
      readings: sortedReadings,
      trend,
    };
  }

  public async getDailyReport(userId: string, date: string): Promise<ReportSummary> {
    const cacheKey = `report:${userId}:daily:${date}`;
    const cached = await redisCache.get<ReportSummary>(cacheKey);
    if (cached) {
      Logger.info(`[Redis Cache Hit] Daily report for user ${userId} (${date})`);
      return cached;
    }

    const readings = await this.readingRepo.findByDateRange(userId, date, date);
    const summary = this.calculateSummary(readings);
    await redisCache.set(cacheKey, summary, 3600);
    return summary;
  }

  public async getWeeklyReport(userId: string, startDate: string, endDate: string): Promise<ReportSummary> {
    const cacheKey = `report:${userId}:weekly:${startDate}_${endDate}`;
    const cached = await redisCache.get<ReportSummary>(cacheKey);
    if (cached) {
      Logger.info(`[Redis Cache Hit] Weekly report for user ${userId} (${startDate} to ${endDate})`);
      return cached;
    }

    const readings = await this.readingRepo.findByDateRange(userId, startDate, endDate);
    const summary = this.calculateSummary(readings);
    await redisCache.set(cacheKey, summary, 3600);
    return summary;
  }

  public async getMonthlyReport(userId: string, year: number, month: number): Promise<ReportSummary> {
    const paddedMonth = month.toString().padStart(2, '0');
    const lastDay = new Date(year, month, 0).getDate();
    const startDate = `${year}-${paddedMonth}-01`;
    const endDate = `${year}-${paddedMonth}-${lastDay}`;

    const cacheKey = `report:${userId}:monthly:${year}_${paddedMonth}`;
    const cached = await redisCache.get<ReportSummary>(cacheKey);
    if (cached) {
      Logger.info(`[Redis Cache Hit] Monthly report for user ${userId} (${year}-${paddedMonth})`);
      return cached;
    }

    const readings = await this.readingRepo.findByDateRange(userId, startDate, endDate);
    const summary = this.calculateSummary(readings);
    await redisCache.set(cacheKey, summary, 3600);
    return summary;
  }

  public async getYearlyReport(userId: string, year: number): Promise<ReportSummary> {
    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;

    const cacheKey = `report:${userId}:yearly:${year}`;
    const cached = await redisCache.get<ReportSummary>(cacheKey);
    if (cached) {
      Logger.info(`[Redis Cache Hit] Yearly report for user ${userId} (${year})`);
      return cached;
    }

    const readings = await this.readingRepo.findByDateRange(userId, startDate, endDate);
    const summary = this.calculateSummary(readings);
    await redisCache.set(cacheKey, summary, 3600);
    return summary;
  }

  public async getCustomReport(userId: string, fromDate: string, toDate: string): Promise<ReportSummary> {
    const cacheKey = `report:${userId}:custom:${fromDate}_${toDate}`;
    const cached = await redisCache.get<ReportSummary>(cacheKey);
    if (cached) {
      Logger.info(`[Redis Cache Hit] Custom report for user ${userId} (${fromDate} to ${toDate})`);
      return cached;
    }

    const readings = await this.readingRepo.findByDateRange(userId, fromDate, toDate);
    const summary = this.calculateSummary(readings);
    await redisCache.set(cacheKey, summary, 3600);
    return summary;
  }
}
