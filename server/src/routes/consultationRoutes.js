const express = require('express');
const Consultation = require('../models/Consultation');
const Appointment = require('../models/Appointment');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// POST /api/consultations — complete a visit for a booked appointment.
// This is the "consultation + complete visit" step of the core flow.
router.post('/', async (req, res, next) => {
  try {
    const { appointmentId, diagnosis, prescription, notes, visitFee } = req.body;
    if (!appointmentId || !diagnosis) {
      return res.status(400).json({ message: 'Appointment and diagnosis are required' });
    }
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return res.status(404).json({ message: 'Appointment not found' });
    if (appointment.status !== 'Booked') {
      return res.status(400).json({ message: `Appointment is already ${appointment.status}` });
    }
    const consultation = await Consultation.create({
      appointment: appointment._id,
      patient: appointment.patient,
      doctor: appointment.doctor,
      diagnosis,
      prescription,
      notes,
      visitFee: visitFee || 0,
    });
    appointment.status = 'Completed';
    await appointment.save();
    const populated = await Consultation.findById(consultation._id)
      .populate('patient', 'name uhid')
      .populate('doctor', 'name specialization');
    return res.status(201).json(populated);
  } catch (err) {
    return next(err);
  }
});

// GET /api/consultations?patient=<id>
router.get('/', async (req, res, next) => {
  try {
    const filter = req.query.patient ? { patient: req.query.patient } : {};
    const consultations = await Consultation.find(filter)
      .populate('patient', 'name uhid')
      .populate('doctor', 'name specialization')
      .sort({ createdAt: -1 });
    res.json(consultations);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
