const express = require('express');
const Doctor = require('../models/Doctor');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /api/doctors
router.get('/', async (req, res, next) => {
  try {
    const doctors = await Doctor.find({ isActive: true }).sort({ name: 1 });
    res.json(doctors);
  } catch (err) {
    next(err);
  }
});

// POST /api/doctors — admin only
router.post('/', authorize('admin'), async (req, res, next) => {
  try {
    const { name, specialization, department, phone, consultationFee } = req.body;
    if (!name || !specialization || !department) {
      return res.status(400).json({ message: 'Name, specialization and department are required' });
    }
    const doctor = await Doctor.create({ name, specialization, department, phone, consultationFee });
    return res.status(201).json(doctor);
  } catch (err) {
    return next(err);
  }
});

// PUT /api/doctors/:id — admin only
router.put('/:id', authorize('admin'), async (req, res, next) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!doctor) return res.status(404).json({ message: 'Doctor not found' });
    return res.json(doctor);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
