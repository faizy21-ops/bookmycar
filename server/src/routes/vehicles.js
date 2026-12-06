import { Router } from 'express';
import VehicleType from '../models/VehicleType.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

// Public: active vehicle types for the booking screen.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const vehicles = await VehicleType.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    res.json({ vehicles });
  })
);

export default router;
