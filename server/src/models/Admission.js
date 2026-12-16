const mongoose = require('mongoose');

const admissionSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    bed: { type: mongoose.Schema.Types.ObjectId, ref: 'Bed', required: true },
    reason: { type: String, trim: true },
    admissionDate: { type: Date, default: Date.now },
    dischargeDate: { type: Date },
    status: { type: String, enum: ['Admitted', 'Discharged'], default: 'Admitted' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Admission', admissionSchema);
