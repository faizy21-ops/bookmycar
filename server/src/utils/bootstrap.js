import User from '../models/User.js';
import VehicleType from '../models/VehicleType.js';

export const DEFAULT_VEHICLES = [
  { name: 'E-Rickshaw', slug: 'e-rickshaw', category: 'rickshaw', icon: '🛺', seats: 4, baseFare: 20, perKm: 8, minFare: 30, isElectric: true, sortOrder: 1, description: 'Eco-friendly electric rickshaw for short city trips' },
  { name: 'Auto Rickshaw', slug: 'auto-rickshaw', category: 'rickshaw', icon: '🛺', seats: 3, baseFare: 25, perKm: 12, minFare: 40, sortOrder: 2, description: 'Classic auto for quick rides' },
  { name: 'Bike Taxi', slug: 'bike-taxi', category: 'bike', icon: '🏍️', seats: 1, baseFare: 15, perKm: 6, minFare: 25, sortOrder: 3, description: 'Beat the traffic, solo rides' },
  { name: 'EV Mini Car', slug: 'ev-mini', category: 'car', icon: '🚙', seats: 4, baseFare: 50, perKm: 14, minFare: 90, isElectric: true, sortOrder: 4, description: 'Comfortable, silent electric hatchback' },
  { name: 'Sedan', slug: 'sedan', category: 'car', icon: '🚗', seats: 4, baseFare: 60, perKm: 16, minFare: 110, sortOrder: 5, description: 'Spacious AC sedan' },
  { name: 'SUV', slug: 'suv', category: 'car', icon: '🚐', seats: 6, baseFare: 90, perKm: 21, minFare: 160, sortOrder: 6, description: 'Room for family and luggage' },
];

const DEFAULT_ADMIN_PASSWORD = 'Admin@123';

/** Stops a public deployment from running with the well-known default admin password. */
export function checkProductionConfig() {
  if (process.env.NODE_ENV !== 'production') return;
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || pw === DEFAULT_ADMIN_PASSWORD || pw.length < 8) {
    throw new Error('Set ADMIN_PASSWORD to a strong password (8+ characters, not the default) before running in production.');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24 || process.env.JWT_SECRET.startsWith('change-this')) {
    throw new Error('Set JWT_SECRET to a long random string before running in production.');
  }
}

/**
 * Makes sure the database is usable on first start (e.g. a new MongoDB Atlas cluster):
 * adds the default vehicle types if there are none, and the admin account if missing.
 * ADMIN_PASSWORD from the environment is the admin's password: if it changes, the
 * admin's password is updated on the next start.
 */
export async function ensureSeedData({ log = console.log } = {}) {
  if ((await VehicleType.estimatedDocumentCount()) === 0) {
    await VehicleType.insertMany(DEFAULT_VEHICLES);
    log(`Added ${DEFAULT_VEHICLES.length} default vehicle types`);
  }

  const email = (process.env.ADMIN_EMAIL || 'admin@bookmycar.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
  const admin = await User.findOne({ email }).select('+password');
  if (!admin) {
    await User.create({ name: 'Admin', email, phone: '9999999999', password, role: 'admin' });
    log(`Admin account created: ${email}`);
    return;
  }
  let changed = false;
  if (admin.role !== 'admin') {
    admin.role = 'admin';
    changed = true;
  }
  if (process.env.ADMIN_PASSWORD && !(await admin.matchPassword(process.env.ADMIN_PASSWORD))) {
    admin.password = process.env.ADMIN_PASSWORD;
    changed = true;
    log(`Admin password updated from ADMIN_PASSWORD for ${email}`);
  }
  if (changed) await admin.save();
}
