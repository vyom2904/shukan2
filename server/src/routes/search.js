import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { searchLimiter } from '../middleware/rateLimiters.js';
import { asyncHandler } from '../utils/ApiError.js';
import { searchDirectory } from '../services/search.js';

const router = express.Router();

router.get(
  '/',
  requireAuth,
  searchLimiter,
  asyncHandler(async (req, res) => {
    const results = await searchDirectory(req.query.q);
    res.set('Cache-Control', 'no-store');
    res.json(results);
  })
);

export default router;
