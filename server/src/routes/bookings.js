import { Router } from 'express';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import VehicleType from '../models/VehicleType.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';
import { calcFare, isValidPlace, tripMetrics } from '../utils/fare.js';

const router = Router();

const toPlace = (p) => ({ address: String(p.address).trim(), lat: Number(p.lat), lng: Number(p.lng) });

// Fare estimate for every active vehicle type (no login needed).
router.post(
  '/quote',
  asyncHandler(async (req, res) => {
    const { pickup, drop } = req.body;
    if (!isValidPlace(pickup) || !isValidPlace(drop)) throw new HttpError(400, 'Pickup and drop locations are required');
    const trip = tripMetrics(toPlace(pickup), toPlace(drop));
    const vehicles = await VehicleType.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    res.json({
      ...trip,
      options: vehicles.map((v) => ({ vehicle: v, fare: calcFare(v, trip.distanceKm) })),
    });
  })
);

router.use(protect);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { pickup, drop, vehicleTypeId, rideType, scheduledAt, passengerName, passengerPhone, passengers, notes, paymentMethod } =
      req.body;
    if (!isValidPlace(pickup) || !isValidPlace(drop)) throw new HttpError(400, 'Pickup and drop locations are required');
    if (!['online', 'cash'].includes(paymentMethod)) throw new HttpError(400, 'Choose a payment method');
    const vehicle = await VehicleType.findOne({ _id: vehicleTypeId, isActive: true });
    if (!vehicle) throw new HttpError(400, 'Selected vehicle is not available');
    const pax = Number(passengers) || 1;
    if (pax > vehicle.seats) throw new HttpError(400, `${vehicle.name} allows max ${vehicle.seats} passengers`);

    let when = new Date();
    if (rideType === 'scheduled') {
      when = new Date(scheduledAt);
      if (Number.isNaN(when.getTime())) throw new HttpError(400, 'Invalid schedule date/time');
      if (when.getTime() < Date.now() + 15 * 60 * 1000) throw new HttpError(400, 'Scheduled rides must be at least 15 minutes from now');
    }

    const p = toPlace(pickup);
    const d = toPlace(drop);
    const trip = tripMetrics(p, d);
    const fare = calcFare(vehicle, trip.distanceKm);
    const isCash = paymentMethod === 'cash';

    const booking = await Booking.create({
      user: req.user._id,
      vehicleType: vehicle._id,
      vehicleSnapshot: { name: vehicle.name, icon: vehicle.icon, category: vehicle.category },
      pickup: p,
      drop: d,
      ...trip,
      fare,
      rideType: rideType === 'scheduled' ? 'scheduled' : 'now',
      scheduledAt: when,
      passengerName: passengerName || req.user.name,
      passengerPhone: passengerPhone || req.user.phone,
      passengers: pax,
      notes: notes || '',
      paymentMethod,
      // Cash rides are confirmed right away; online rides wait for payment.
      status: isCash ? 'confirmed' : 'pending',
      statusHistory: [
        { status: 'pending', note: 'Booking created' },
        ...(isCash ? [{ status: 'confirmed', note: 'Confirmed – pay cash to driver' }] : []),
      ],
    });

    if (isCash) {
      await Payment.create({
        booking: booking._id,
        user: req.user._id,
        amount: fare.total,
        method: 'cash',
        gateway: 'cash',
        status: 'pending',
      });
    }

    res.status(201).json({ booking });
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const bookings = await Booking.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ bookings });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) throw new HttpError(404, 'Booking not found');
    const payments = await Payment.find({ booking: booking._id }).sort({ createdAt: -1 });
    res.json({ booking, payments });
  })
);

router.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) throw new HttpError(404, 'Booking not found');
    if (!['pending', 'confirmed', 'assigned'].includes(booking.status)) {
      throw new HttpError(400, `A ${booking.status} ride cannot be cancelled`);
    }
    booking.status = 'cancelled';
    booking.cancelledBy = 'user';
    booking.cancelReason = req.body.reason || 'Cancelled by customer';
    booking.statusHistory.push({ status: 'cancelled', note: booking.cancelReason });
    await booking.save();
    // Pending cash payment is no longer due.
    await Payment.updateMany({ booking: booking._id, status: { $in: ['pending', 'created'] } }, { status: 'failed', failureReason: 'Booking cancelled' });
    res.json({ booking });
  })
);

export default router;
