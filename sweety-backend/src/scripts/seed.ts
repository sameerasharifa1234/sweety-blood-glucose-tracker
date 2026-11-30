/**
 * Seed Script — creates a demo user account.
 *
 * Usage:
 *   pnpm seed            (via the package.json script)
 *   npx tsx src/scripts/seed.ts
 *
 * Demo credentials:
 *   Email:    sameerasharifakd@gmail.com
 *   Password: 8148925979
 */

import 'reflect-metadata';
import { hash } from 'bcryptjs';
import { connectDatabase, AppDataSource } from '../infrastructure/database';
import { UserEntity } from '../adapters/models/UserEntity';
import { Logger } from '../shared/logger';

const DEMO_USER = {
  name: 'Sameera Sharif',
  email: 'sameerasharifakd@gmail.com',
  password: '8148925979', // 10-digit mobile number, meets policy
  role: 'patient' as const,
};

async function seed() {
  await connectDatabase();
  const userRepo = AppDataSource.getRepository(UserEntity);

  // Check if demo user already exists
  const existing = await userRepo.findOneBy({ email: DEMO_USER.email });
  if (existing) {
    Logger.warn(`User (${DEMO_USER.email}) already exists — skipping seed.`);
    await AppDataSource.destroy();
    return;
  }

  // Create demo user
  const passwordHash = await hash(DEMO_USER.password, 12);
  const user = userRepo.create({
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    password_hash: passwordHash,
    role: DEMO_USER.role,
  });
  await userRepo.save(user);

  Logger.info('');
  Logger.info('═══════════════════════════════════════════');
  Logger.info('  🌱 Seed complete!');
  Logger.info('');
  Logger.info('  Login with:');
  Logger.info(`    Email:    ${DEMO_USER.email}`);
  Logger.info(`    Password: ${DEMO_USER.password}`);
  Logger.info('═══════════════════════════════════════════');
  Logger.info('');

  await AppDataSource.destroy();
}

seed().catch((err) => {
  Logger.error('Seed failed:', err);
  process.exit(1);
});
