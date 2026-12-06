import mongoose from 'mongoose';

const placeSchema = new mongoose.Schema(
  {
    address: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false }
);

export const BOOKING_STATUSES = ['pending', 'confirmed', 'assigned', 'ongoing', 'completed', 'cancelled'];

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicleType: { type: mongoose.Schema.Types.ObjectId, ref: 'VehicleType', required: true },
    vehicleSnapshot: {
      name: String,
      icon: String,
      category: String,
    },
    pickup: { type: placeSchema, required: true },
    drop: { type: placeSchema, required: true },
    distanceKm: { type: Number, required: true },
    durationMin: { type: Number, required: true },
    fare: {
      base: Number,
      distance: Number,
      total: { type: Number, required: true },
    },
    rideType: { type: String, enum: ['now', 'scheduled'], default: 'now' },
    scheduledAt: { type: Date, default: Date.now },
    passengerName: { type: String, required: true },
    passengerPhone: { type: String, required: true },
    passengers: { type: Number, default: 1, min: 1 },
    notes: { type: String, default: '' },
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending' },
    paymentMethod: { type: String, enum: ['online', 'cash'], required: true },
    paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded', 'failed'], default: 'unpaid' },
    rideOtp: { type: String },
    driver: {
      name: String,
      phone: String,
      vehicleNumber: String,
    },
    cancelReason: { type: String },
    cancelledBy: { type: String, enum: ['user', 'admin'] },
    statusHistory: [
      {
        status: String,
        note: String,
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

bookingSchema.pre('validate', function setDefaults(next) {
  if (!this.bookingCode) {
    const rand = Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');
    this.bookingCode = `BMC${Date.now().toString(36).toUpperCase()}${rand.toUpperCase()}`;
  }
  if (!this.rideOtp) this.rideOtp = String(Math.floor(1000 + Math.random() * 9000));
  next();
});

export default mongoose.model('Booking', bookingSchema);
