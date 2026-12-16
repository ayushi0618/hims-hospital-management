const express = require('express');
const Patient = require('../models/Patient');
const { protect } = require('../middleware/auth');
const { generateUHID } = require('../utils/uhid');

const router = express.Router();
router.use(protect); // every patient route needs login

// GET /api/patients?search=ram  (search by name, phone or UHID)
router.get('/', async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = search
      ? {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { phone: { $regex: search, $options: 'i' } },
            { uhid: { $regex: search, $options: 'i' } },
          ],
        }
      : {};
    const patients = await Patient.find(filter).sort({ createdAt: -1 });
    res.json(patients);
  } catch (err) {
    next(err);
  }
});

// POST /api/patients — register, UHID is auto-generated
router.post('/', async (req, res, next) => {
  try {
    const { name, age, gender, phone, address, bloodGroup } = req.body;
    if (!name || age === undefined || !gender || !phone) {
      return res.status(400).json({ message: 'Name, age, gender and phone are required' });
    }
    const patient = await Patient.create({
      uhid: await generateUHID(),
      name, age, gender, phone, address, bloodGroup,
    });
    return res.status(201).json(patient);
  } catch (err) {
    return next(err);
  }
});

// GET /api/patients/:id
router.get('/:id', async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    return res.json(patient);
  } catch (err) {
    return next(err);
  }
});

// PUT /api/patients/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { name, age, gender, phone, address, bloodGroup } = req.body;
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { name, age, gender, phone, address, bloodGroup },
      { new: true, runValidators: true }
    );
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    return res.json(patient);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
