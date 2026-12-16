const express = require('express');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

const populate = (q) =>
  q.populate('patient', 'name uhid phone').populate('doctor', 'name specialization department');

// GET /api/appointments?date=2026-12-16&status=Booked
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.date) {
      const day = new Date(req.query.date);
      const nextDay = new Date(day);
      nextDay.setDate(day.getDate() + 1);
      filter.date = { $gte: day, $lt: nextDay };
    }
    const appointments = await populate(Appointment.find(filter)).sort({ date: 1, tokenNumber: 1 });
    res.json(appointments);
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments — book; token = next in that doctor's queue that day
router.post('/', async (req, res, next) => {
  try {
    const { patient, doctor, date, timeSlot, reason } = req.body;
    if (!patient || !doctor || !date || !timeSlot) {
      return res.status(400).json({ message: 'Patient, doctor, date and time slot are required' });
    }
    if (!(await Patient.findById(patient))) {
      return res.status(404).json({ message: 'Patient not found' });
    }
    if (!(await Doctor.findById(doctor))) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    const day = new Date(date);
    const nextDay = new Date(day);
    nextDay.setDate(day.getDate() + 1);
    const bookedThatDay = await Appointment.countDocuments({
      doctor,
      date: { $gte: day, $lt: nextDay },
      status: { $ne: 'Cancelled' },
    });
    const appointment = await Appointment.create({
      patient, doctor, date, timeSlot, reason,
      tokenNumber: bookedThatDay + 1,
    });
    return res.status(201).json(await populate(Appointment.findById(appointment._id)));
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/appointments/:id/cancel
router.patch('/:id/cancel', async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    if (appointment.status === 'Completed') {
      return res.status(400).json({ message: 'Completed visit cannot be cancelled' });
    }
    appointment.status = 'Cancelled';
    await appointment.save();
    return res.json(await populate(Appointment.findById(appointment._id)));
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
