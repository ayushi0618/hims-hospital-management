const express = require('express');
const Bill = require('../models/Bill');
const Admission = require('../models/Admission');
const Bed = require('../models/Bed');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

const populate = (q) => q.populate('patient', 'name uhid phone');

// GET /api/billing
router.get('/', async (req, res, next) => {
  try {
    const bills = await populate(Bill.find()).sort({ createdAt: -1 });
    res.json(bills);
  } catch (err) {
    next(err);
  }
});

// POST /api/billing/generate
// Builds the itemised bill for an admission. Room charge is computed on
// the server: days stayed (minimum 1) x bed daily rate. Extra charges
// (medicines, lab tests, consultation...) come in as extraItems.
router.post('/generate', async (req, res, next) => {
  try {
    const { admissionId, extraItems = [] } = req.body;
    if (!admissionId) return res.status(400).json({ message: 'Admission is required' });
    const admission = await Admission.findById(admissionId);
    if (!admission) return res.status(404).json({ message: 'Admission not found' });
    if (await Bill.findOne({ admission: admissionId })) {
      return res.status(409).json({ message: 'Bill already generated for this admission' });
    }
    const bed = await Bed.findById(admission.bed);
    const msPerDay = 24 * 60 * 60 * 1000;
    const days = Math.max(
      1,
      Math.ceil((Date.now() - new Date(admission.admissionDate).getTime()) / msPerDay)
    );
    const items = [
      {
        description: `Room charge — ${bed.bedNumber} (${bed.ward}) x ${days} day(s) @ ₹${bed.dailyRate}`,
        amount: days * bed.dailyRate,
      },
      ...extraItems
        .filter((item) => item.description && Number(item.amount) > 0)
        .map((item) => ({ description: item.description, amount: Number(item.amount) })),
    ];
    const bill = await Bill.create({
      admission: admission._id,
      patient: admission.patient,
      items,
      total: 0, // recomputed by the model's pre-save hook
      balance: 0,
    });
    return res.status(201).json(await populate(Bill.findById(bill._id)));
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/billing/:id/pay — record a payment (partial or full settle)
router.patch('/:id/pay', async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Enter a valid payment amount' });
    }
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: 'Bill not found' });
    if (bill.balance === 0) return res.status(400).json({ message: 'Bill is already settled' });
    bill.paidAmount = Math.min(bill.paidAmount + amount, bill.total);
    await bill.save(); // balance/status recomputed by pre-save hook
    return res.json(await populate(Bill.findById(bill._id)));
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
