import { IReadingRepository } from '../../interfaces/IReadingRepository';
import { ReadingEntity } from '../../../adapters/models/ReadingEntity';

export interface DashboardStatsResponse {
  timeInRangePercentage: number;
  inRangeCount: number;
  outOfRangeCount: number;
  totalReadings: number;
  averageReading: number;
  highestReading: number;
  lowestReading: number;
  recentReadings: ReadingEntity[];
  trend: { date: string; value: number; timeSlot: string }[];
}

export class GetDashboardStatsUseCase {
  constructor(private readingRepo: IReadingRepository) {}

  public async execute(userId: string): Promise<DashboardStatsResponse> {
    const allReadings = await this.readingRepo.getAll(userId);

    if (allReadings.length === 0) {
      return {
        timeInRangePercentage: 0,
        inRangeCount: 0,
        outOfRangeCount: 0,
        totalReadings: 0,
        averageReading: 0,
        highestReading: 0,
        lowestReading: 0,
        recentReadings: [],
        trend: [],
      };
    }

    const values = allReadings.map((r) => r.glucose_value);
    const inRange = allReadings.filter((r) => r.glucose_value >= 70 && r.glucose_value <= 180);
    const inRangeCount = inRange.length;
    const outOfRangeCount = allReadings.length - inRangeCount;
    const timeInRangePercentage = Math.round((inRangeCount / allReadings.length) * 100);

    const highestReading = Math.max(...values);
    const lowestReading = Math.min(...values);
    const sum = values.reduce((acc, curr) => acc + curr, 0);
    const averageReading = parseFloat((sum / values.length).toFixed(1));

    const recentReadings = await this.readingRepo.getRecent(userId, 5);

    // 7-day or last 10 readings trend
    const trend = allReadings.slice(-10).map((r) => ({
      date: r.reading_date,
      value: r.glucose_value,
      timeSlot: r.time_slot,
    }));

    return {
      timeInRangePercentage,
      inRangeCount,
      outOfRangeCount,
      totalReadings: allReadings.length,
      averageReading,
      highestReading,
      lowestReading,
      recentReadings,
      trend,
    };
  }
}
