import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import VehicleType from './models/VehicleType.js';
import { DEFAULT_VEHICLES, ensureSeedData } from './utils/bootstrap.js';

// Manual seed: also adds any default vehicle type that is missing by slug.
async function seed() {
  await connectDB();
  for (const v of DEFAULT_VEHICLES) {
    await VehicleType.updateOne({ slug: v.slug }, { $setOnInsert: v }, { upsert: true });
  }
  await ensureSeedData();
  console.log(`Vehicle types: ${await VehicleType.countDocuments()}. Admin: ${process.env.ADMIN_EMAIL || 'admin@bookmycar.com'}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
