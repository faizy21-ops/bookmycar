import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    method: { type: String, enum: ['online', 'cash'], required: true },
    gateway: { type: String, enum: ['demo', 'cash'], required: true },
    channel: { type: String, enum: ['upi', 'card', 'netbanking', 'wallet'] },
    status: { type: String, enum: ['created', 'pending', 'success', 'failed', 'refunded'], default: 'created' },
    orderId: { type: String },
    transactionId: { type: String },
    failureReason: { type: String },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('Payment', paymentSchema);
