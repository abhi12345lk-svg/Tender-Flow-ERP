import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/User.js';
import { FinancialYear } from '../models/FinancialYear.js';
import { Subdivision } from '../models/Subdivision.js';
import { WorkOrder } from '../models/WorkOrder.js';
import { Agreement } from '../models/Agreement.js';
import { Billing } from '../models/Billing.js';
import { FmdSd } from '../models/FmdSd.js';

export const seedDatabase = async () => {
  console.log('[Seed] Checking initialization requirements...');

  // Create initial admin only when explicitly configured via environment variables
  const userCount = await User.countDocuments();
  if (userCount === 0 && config.initialAdmin.email && config.initialAdmin.password) {
    console.log(`[Seed] Creating configured administrator: ${config.initialAdmin.email}`);
    await User.create({
      name: config.initialAdmin.name,
      email: config.initialAdmin.email,
      password: config.initialAdmin.password,
      role: config.initialAdmin.role,
      department: 'Operations & Contract Management',
    });
    console.log('[Seed] Configured administrator created.');
  }

  console.log('[Seed] Database check complete (0 demo or starter business records seeded).');
};

// If run directly from CLI (npm run seed)
if (process.argv[1]?.endsWith('seed.js')) {
  (async () => {
    try {
      await connectDatabase();
      await seedDatabase();
      console.log('Seeding completed successfully.');
      await disconnectDatabase();
      process.exit(0);
    } catch (err) {
      console.error('Seeding failed:', err);
      process.exit(1);
    }
  })();
}
