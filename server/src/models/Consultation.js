const mongoose = require('mongoose');

// A completed OPD visit, created when an appointment is completed.
const consultationSchema = new mongoose.Schema(
  {
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    diagnosis: { type: String, required: true, trim: true },
    prescription: { type: String, trim: true },
    notes: { type: String, trim: true },
    visitFee: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Consultation', consultationSchema);
