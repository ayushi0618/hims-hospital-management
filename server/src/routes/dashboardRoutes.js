const express = require('express');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const Admission = require('../models/Admission');
const Bed = require('../models/Bed');
const Bill = require('../models/Bill');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /api/dashboard/stats — numbers for the dashboard stat cards
router.get('/stats', async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfToday.getDate() + 1);

    const [
      totalPatients,
      totalDoctors,
      appointmentsToday,
      currentlyAdmitted,
      bedsAvailable,
      bedsOccupied,
      pendingBills,
    ] = await Promise.all([
      Patient.countDocuments(),
      Doctor.countDocuments({ isActive: true }),
      Appointment.countDocuments({ date: { $gte: startOfToday, $lt: startOfTomorrow } }),
      Admission.countDocuments({ status: 'Admitted' }),
      Bed.countDocuments({ status: 'Available' }),
      Bed.countDocuments({ status: 'Occupied' }),
      Bill.countDocuments({ balance: { $gt: 0 } }),
    ]);

    res.json({
      totalPatients,
      totalDoctors,
      appointmentsToday,
      currentlyAdmitted,
      bedsAvailable,
      bedsOccupied,
      pendingBills,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
