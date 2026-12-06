import { Router } from 'express';
import crypto from 'crypto';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';

/*
 * Dummy payment gateway.
 * This project does not take real money: "online" payments go through a
 * simulated checkout (UPI / Card / Net banking) that the user confirms or fails.
 */

const router = Router();
router.use(protect);

const ONLINE_CHANNELS = ['upi', 'card', 'netbanking', 'wallet'];

router.post(
  '/order',
  asyncHandler(async (req, res) => {
    const booking = await Booking.findOne({ _id: req.body.bookingId, user: req.user._id });
    if (!booking) throw new HttpError(404, 'Booking not found');
    if (booking.paymentMethod !== 'online') throw new HttpError(400, 'This booking is pay-by-cash');
    if (booking.paymentStatus === 'paid') throw new HttpError(400, 'This booking is already paid');
    if (booking.status === 'cancelled') throw new HttpError(400, 'This booking was cancelled');

    const payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      amount: booking.fare.total,
      method: 'online',
      gateway: 'demo',
      status: 'created',
      orderId: `order_${crypto.randomBytes(7).toString('hex')}`,
    });
    res.status(201).json({ payment, booking });
  })
);

router.post(
  '/:id/complete',
  asyncHandler(async (req, res) => {
    const { outcome, channel } = req.body;
    const payment = await Payment.findOne({ _id: req.params.id, user: req.user._id, gateway: 'demo' });
    if (!payment) throw new HttpError(404, 'Payment not found');
    if (payment.status !== 'created') throw new HttpError(400, 'This payment is already processed');
    if (ONLINE_CHANNELS.includes(channel)) payment.channel = channel;

    const booking = await Booking.findById(payment.booking);
    if (outcome !== 'success') {
      payment.status = 'failed';
      payment.failureReason = req.body.reason || 'Payment declined';
      await payment.save();
      if (booking.paymentStatus === 'unpaid') {
        booking.paymentStatus = 'failed';
        await booking.save();
      }
      return res.json({ payment, booking });
    }

    payment.status = 'success';
    payment.transactionId = `txn_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    payment.paidAt = new Date();
    await payment.save();

    booking.paymentStatus = 'paid';
    if (booking.status === 'pending') {
      booking.status = 'confirmed';
      booking.statusHistory.push({ status: 'confirmed', note: `Payment received (${payment.transactionId})` });
    }
    await booking.save();
    res.json({ payment, booking });
  })
);

router.get(
  '/my',
  asyncHandler(async (req, res) => {
    const payments = await Payment.find({ user: req.user._id })
      .populate('booking', 'bookingCode vehicleSnapshot pickup drop')
      .sort({ createdAt: -1 });
    res.json({ payments });
  })
);

export default router;
