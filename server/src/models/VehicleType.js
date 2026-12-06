import mongoose from 'mongoose';

const vehicleTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: String, enum: ['car', 'rickshaw', 'bike', 'other'], default: 'car' },
    icon: { type: String, default: '🚗' },
    description: { type: String, default: '' },
    seats: { type: Number, default: 4 },
    baseFare: { type: Number, required: true, min: 0 },
    perKm: { type: Number, required: true, min: 0 },
    minFare: { type: Number, default: 0, min: 0 },
    isElectric: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('VehicleType', vehicleTypeSchema);
