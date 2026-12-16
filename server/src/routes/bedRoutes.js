const express = require('express');
const Bed = require('../models/Bed');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /api/beds?status=Available
router.get('/', async (req, res, next) => {
  try {
    const filter = req.query.status ? { status: req.query.status } : {};
    const beds = await Bed.find(filter).sort({ ward: 1, bedNumber: 1 });
    res.json(beds);
  } catch (err) {
    next(err);
  }
});

// POST /api/beds — admin only
router.post('/', authorize('admin'), async (req, res, next) => {
  try {
    const { bedNumber, ward, type, dailyRate } = req.body;
    if (!bedNumber || !ward || dailyRate === undefined) {
      return res.status(400).json({ message: 'Bed number, ward and daily rate are required' });
    }
    const bed = await Bed.create({ bedNumber, ward, type, dailyRate });
    return res.status(201).json(bed);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
