const express = require('express');
const Admission = require('../models/Admission');
const Bed = require('../models/Bed');
const Bill = require('../models/Bill');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

const populate = (q) =>
  q
    .populate('patient', 'name uhid phone')
    .populate('doctor', 'name specialization')
    .populate('bed', 'bedNumber ward type dailyRate status');

// GET /api/admissions?status=Admitted
router.get('/', async (req, res, next) => {
  try {
    const filter = req.query.status ? { status: req.query.status } : {};
    const admissions = await populate(Admission.find(filter)).sort({ admissionDate: -1 });
    // Attach each admission's bill (if generated) so the UI can show dues.
    const bills = await Bill.find({ admission: { $in: admissions.map((a) => a._id) } });
    const billByAdmission = Object.fromEntries(bills.map((b) => [String(b.admission), b]));
    res.json(
      admissions.map((a) => ({ ...a.toObject(), bill: billByAdmission[String(a._id)] || null }))
    );
  } catch (err) {
    next(err);
  }
});

// POST /api/admissions — admit a patient and allocate a bed.
// Double-allocation is blocked: the bed must currently be Available,
// and the patient must not already have an active admission.
router.post('/', async (req, res, next) => {
  try {
    const { patient, doctor, bed, reason } = req.body;
    if (!patient || !doctor || !bed) {
      return res.status(400).json({ message: 'Patient, doctor and bed are required' });
    }
    if (!(await Patient.findById(patient))) {
      return res.status(404).json({ message: 'Patient not found' });
    }
    if (!(await Doctor.findById(doctor))) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    const alreadyAdmitted = await Admission.findOne({ patient, status: 'Admitted' });
    if (alreadyAdmitted) {
      return res.status(409).json({ message: 'Patient is already admitted' });
    }
    const bedDoc = await Bed.findById(bed);
    if (!bedDoc) return res.status(404).json({ message: 'Bed not found' });
    if (bedDoc.status !== 'Available') {
      return res.status(409).json({ message: `Bed ${bedDoc.bedNumber} is already occupied` });
    }
    const admission = await Admission.create({ patient, doctor, bed, reason });
    bedDoc.status = 'Occupied';
    await bedDoc.save();
    return res.status(201).json(await populate(Admission.findById(admission._id)));
  } catch (err) {
    return next(err);
  }
});

// POST /api/admissions/:id/discharge
// Core business rule, enforced on the server: discharge is BLOCKED while
// the bill has a pending balance. On success the bed becomes Available.
router.post('/:id/discharge', async (req, res, next) => {
  try {
    const admission = await Admission.findById(req.params.id);
    if (!admission) return res.status(404).json({ message: 'Admission not found' });
    if (admission.status === 'Discharged') {
      return res.status(400).json({ message: 'Patient is already discharged' });
    }
    const bill = await Bill.findOne({ admission: admission._id });
    if (!bill) {
      return res.status(400).json({ message: 'Generate and settle the bill before discharge' });
    }
    if (bill.balance > 0) {
      return res.status(400).json({
        message: `Discharge blocked: ₹${bill.balance} dues pending. Settle the bill first.`,
        balance: bill.balance,
      });
    }
    admission.status = 'Discharged';
    admission.dischargeDate = new Date();
    await admission.save();
    await Bed.findByIdAndUpdate(admission.bed, { status: 'Available' });
    return res.json(await populate(Admission.findById(admission._id)));
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
