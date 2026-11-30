import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { UserEntity } from './UserEntity';

@Entity('glucose_readings')
@Index(['user_id', 'reading_date'])
export class ReadingEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  user_id!: string;

  @Column({ type: 'numeric', precision: 6, scale: 2 })
  glucose_value!: number;

  @Column({ type: 'varchar', length: 20, default: 'mg/dL' })
  unit!: string;

  @Column({ type: 'varchar', length: 50 })
  time_slot!: string;

  @Column({ type: 'date' })
  reading_date!: string; // 'YYYY-MM-DD'

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @CreateDateColumn({ type: 'timestamp with time zone' })
  created_at!: Date;

  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updated_at!: Date;

  @ManyToOne(() => UserEntity, (user) => user.readings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: UserEntity;
}
