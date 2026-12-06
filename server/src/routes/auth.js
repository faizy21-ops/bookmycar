import { Router } from 'express';
import User from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../utils/asyncHandler.js';

const router = Router();

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  createdAt: u.createdAt,
});

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) throw new HttpError(400, 'All fields are required');
    if (password.length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    if (!/^\+?\d{10,13}$/.test(String(phone).replace(/\s/g, ''))) throw new HttpError(400, 'Enter a valid phone number');
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) throw new HttpError(409, 'An account with this email already exists');
    const user = await User.create({ name, email, phone, password });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) throw new HttpError(400, 'Email and password are required');
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) throw new HttpError(401, 'Invalid email or password');
    if (user.isBlocked) throw new HttpError(403, 'Your account has been blocked. Contact support.');
    res.json({ token: signToken(user), user: publicUser(user) });
  })
);

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

router.put(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    const { name, phone } = req.body;
    if (name) req.user.name = name;
    if (phone) req.user.phone = phone;
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  })
);

router.put(
  '/password',
  protect,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) throw new HttpError(400, 'New password must be at least 6 characters');
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.matchPassword(currentPassword || ''))) throw new HttpError(400, 'Current password is wrong');
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password updated' });
  })
);

export default router;
