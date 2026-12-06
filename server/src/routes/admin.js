import { Router } from 'express';
import mongoose from 'mongoose';
import Booking, { BOOKING_STATUSES } from '../models/Booking.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import VehicleType from '../models/VehicleType.js';
import { adminOnly, protect } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';

const router = Router();
router.use(protect, adminOnly);

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const paging = (req) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  return { page, limit, skip: (page - 1) * limit };
};

/* ---------------- Dashboard ---------------- */
router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const weekAgo = new Date(startOfToday);
    weekAgo.setDate(weekAgo.getDate() - 6);

    const [users, totalBookings, todayBookings, byStatus, revenueAgg, todayRevenueAgg, pendingCash, byVehicle, daily, recent] =
      await Promise.all([
        User.countDocuments({ role: 'user' }),
        Booking.countDocuments(),
        Booking.countDocuments({ createdAt: { $gte: startOfToday } }),
        Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        Payment.aggregate([{ $match: { status: 'success' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
        Payment.aggregate([
          { $match: { status: 'success', paidAt: { $gte: startOfToday } } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ]),
        Payment.aggregate([
          { $match: { status: 'pending', method: 'cash' } },
          { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
        ]),
        Booking.aggregate([
          { $match: { status: { $ne: 'cancelled' } } },
          { $group: { _id: '$vehicleSnapshot.name', icon: { $first: '$vehicleSnapshot.icon' }, count: { $sum: 1 }, value: { $sum: '$fare.total' } } },
          { $sort: { count: -1 } },
        ]),
        Booking.aggregate([
          { $match: { createdAt: { $gte: weekAgo } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+05:30' } },
              bookings: { $sum: 1 },
              value: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 0, '$fare.total'] } },
            },
          },
        ]),
        Booking.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email'),
      ]);

    // Fill in missing days so the chart always has 7 bars.
    const days = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(weekAgo);
      d.setDate(d.getDate() + i);
      const key = new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
      const found = daily.find((x) => x._id === key);
      days.push({ date: key, bookings: found?.bookings || 0, value: found?.value || 0 });
    }

    res.json({
      users,
      totalBookings,
      todayBookings,
      revenue: revenueAgg[0]?.total || 0,
      todayRevenue: todayRevenueAgg[0]?.total || 0,
      pendingCash: { amount: pendingCash[0]?.total || 0, count: pendingCash[0]?.count || 0 },
      byStatus: Object.fromEntries(BOOKING_STATUSES.map((s) => [s, byStatus.find((x) => x._id === s)?.count || 0])),
      byVehicle,
      daily: days,
      recent,
    });
  })
);

/* ---------------- Bookings ---------------- */
router.get(
  '/bookings',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = paging(req);
    const filter = {};
    if (req.query.status && BOOKING_STATUSES.includes(req.query.status)) filter.status = req.query.status;
    if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
    if (req.query.vehicle && mongoose.isValidObjectId(req.query.vehicle)) filter.vehicleType = req.query.vehicle;
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
      if (req.query.to) filter.createdAt.$lte = new Date(`${req.query.to}T23:59:59.999`);
    }
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(req.query.q.trim()), 'i');
      const users = await User.find({ $or: [{ name: rx }, { email: rx }, { phone: rx }] }).select('_id');
      filter.$or = [
        { bookingCode: rx },
        { passengerName: rx },
        { passengerPhone: rx },
        { 'pickup.address': rx },
        { 'drop.address': rx },
        { user: { $in: users.map((u) => u._id) } },
      ];
    }
    const [bookings, total] = await Promise.all([
      Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email phone'),
      Booking.countDocuments(filter),
    ]);
    res.json({ bookings, total, page, pages: Math.ceil(total / limit) || 1 });
  })
);

router.get(
  '/bookings/:id',
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id).populate('user', 'name email phone createdAt');
    if (!booking) throw new HttpError(404, 'Booking not found');
    const payments = await Payment.find({ booking: booking._id }).sort({ createdAt: -1 });
    res.json({ booking, payments });
  })
);

router.patch(
  '/bookings/:id',
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new HttpError(404, 'Booking not found');
    const { status, note, driver } = req.body;

    if (driver) {
      booking.driver = { name: driver.name || '', phone: driver.phone || '', vehicleNumber: driver.vehicleNumber || '' };
      if (!status && booking.status === 'confirmed') {
        booking.status = 'assigned';
        booking.statusHistory.push({ status: 'assigned', note: `Driver ${driver.name} assigned` });
      }
    }

    if (status && status !== booking.status) {
      if (!BOOKING_STATUSES.includes(status)) throw new HttpError(400, 'Invalid status');
      if (['completed', 'cancelled'].includes(booking.status)) throw new HttpError(400, `Booking is already ${booking.status}`);
      if (status === 'assigned' && !booking.driver?.name) throw new HttpError(400, 'Assign a driver first');
      booking.status = status;
      booking.statusHistory.push({ status, note: note || `Status changed to ${status} by admin` });

      if (status === 'cancelled') {
        booking.cancelledBy = 'admin';
        booking.cancelReason = note || 'Cancelled by admin';
        await Payment.updateMany(
          { booking: booking._id, status: { $in: ['pending', 'created'] } },
          { status: 'failed', failureReason: 'Booking cancelled' }
        );
      }
      // A completed cash ride means the driver collected the money.
      if (status === 'completed' && booking.paymentMethod === 'cash' && booking.paymentStatus !== 'paid') {
        await Payment.updateMany(
          { booking: booking._id, method: 'cash', status: 'pending' },
          { status: 'success', paidAt: new Date(), transactionId: `cash_${booking.bookingCode}` }
        );
        booking.paymentStatus = 'paid';
      }
    }

    await booking.save();
    await booking.populate('user', 'name email phone createdAt');
    const payments = await Payment.find({ booking: booking._id }).sort({ createdAt: -1 });
    res.json({ booking, payments });
  })
);

/* ---------------- Payments ---------------- */
router.get(
  '/payments',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = paging(req);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.method) filter.method = req.query.method;
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(req.query.q.trim()), 'i');
      const [users, bookings] = await Promise.all([
        User.find({ $or: [{ name: rx }, { email: rx }] }).select('_id'),
        Booking.find({ bookingCode: rx }).select('_id'),
      ]);
      filter.$or = [
        { orderId: rx },
        { transactionId: rx },
        { user: { $in: users.map((u) => u._id) } },
        { booking: { $in: bookings.map((b) => b._id) } },
      ];
    }
    const [payments, total, summary] = await Promise.all([
      Payment.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email')
        .populate('booking', 'bookingCode status'),
      Payment.countDocuments(filter),
      Payment.aggregate([{ $group: { _id: '$status', amount: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    ]);
    res.json({ payments, total, page, pages: Math.ceil(total / limit) || 1, summary });
  })
);

router.patch(
  '/payments/:id',
  asyncHandler(async (req, res) => {
    const payment = await Payment.findById(req.params.id);
    if (!payment) throw new HttpError(404, 'Payment not found');
    const { status } = req.body;
    if (!['success', 'refunded'].includes(status)) throw new HttpError(400, 'Admin can mark a payment as received or refunded');
    if (status === 'success' && payment.status !== 'pending') throw new HttpError(400, 'Only pending (cash) payments can be marked received');
    if (status === 'refunded' && payment.status !== 'success') throw new HttpError(400, 'Only successful payments can be refunded');

    payment.status = status;
    if (status === 'success') {
      payment.paidAt = new Date();
      payment.transactionId = payment.transactionId || `cash_${payment._id.toString().slice(-8)}`;
    }
    await payment.save();
    await Booking.updateOne({ _id: payment.booking }, { paymentStatus: status === 'success' ? 'paid' : 'refunded' });
    await payment.populate([{ path: 'user', select: 'name email' }, { path: 'booking', select: 'bookingCode status' }]);
    res.json({ payment });
  })
);

/* ---------------- Users ---------------- */
router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = paging(req);
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(req.query.q.trim()), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);
    const stats = await Booking.aggregate([
      { $match: { user: { $in: users.map((u) => u._id) } } },
      {
        $group: {
          _id: '$user',
          bookings: { $sum: 1 },
          spent: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$fare.total', 0] } },
        },
      },
    ]);
    const withStats = users.map((u) => {
      const s = stats.find((x) => String(x._id) === String(u._id));
      return { ...u, bookings: s?.bookings || 0, spent: s?.spent || 0 };
    });
    res.json({ users: withStats, total, page, pages: Math.ceil(total / limit) || 1 });
  })
);

router.patch(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new HttpError(404, 'User not found');
    if (String(user._id) === String(req.user._id)) throw new HttpError(400, 'You cannot change your own account here');
    if (typeof req.body.isBlocked === 'boolean') user.isBlocked = req.body.isBlocked;
    if (['user', 'admin'].includes(req.body.role)) user.role = req.body.role;
    await user.save();
    res.json({ user });
  })
);

/* ---------------- Vehicle types ---------------- */
const VEHICLE_FIELDS = ['name', 'slug', 'category', 'icon', 'description', 'seats', 'baseFare', 'perKm', 'minFare', 'isElectric', 'isActive', 'sortOrder'];
const pickVehicle = (body) => Object.fromEntries(VEHICLE_FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

router.get(
  '/vehicles',
  asyncHandler(async (req, res) => {
    const vehicles = await VehicleType.find().sort({ sortOrder: 1, name: 1 }).lean();
    const counts = await Booking.aggregate([{ $group: { _id: '$vehicleType', count: { $sum: 1 } } }]);
    res.json({
      vehicles: vehicles.map((v) => ({ ...v, bookings: counts.find((c) => String(c._id) === String(v._id))?.count || 0 })),
    });
  })
);

router.post(
  '/vehicles',
  asyncHandler(async (req, res) => {
    const data = pickVehicle(req.body);
    if (!data.slug && data.name) data.slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const vehicle = await VehicleType.create(data);
    res.status(201).json({ vehicle });
  })
);

router.put(
  '/vehicles/:id',
  asyncHandler(async (req, res) => {
    const vehicle = await VehicleType.findByIdAndUpdate(req.params.id, pickVehicle(req.body), { new: true, runValidators: true });
    if (!vehicle) throw new HttpError(404, 'Vehicle type not found');
    res.json({ vehicle });
  })
);

router.delete(
  '/vehicles/:id',
  asyncHandler(async (req, res) => {
    const used = await Booking.exists({ vehicleType: req.params.id });
    if (used) {
      await VehicleType.updateOne({ _id: req.params.id }, { isActive: false });
      return res.json({ message: 'This vehicle has bookings, so it was deactivated instead of deleted' });
    }
    await VehicleType.deleteOne({ _id: req.params.id });
    res.json({ message: 'Vehicle type deleted' });
  })
);

export default router;
