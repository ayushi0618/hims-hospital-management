const mongoose = require('mongoose');

const bedSchema = new mongoose.Schema(
  {
    bedNumber: { type: String, required: true, unique: true, trim: true }, // e.g. "GW-101"
    ward: { type: String, required: true, trim: true }, // e.g. "General Ward"
    type: { type: String, enum: ['General', 'Semi-Private', 'Private', 'ICU'], default: 'General' },
    dailyRate: { type: Number, required: true, min: 0 }, // room charge per day (INR)
    status: { type: String, enum: ['Available', 'Occupied'], default: 'Available' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bed', bedSchema);
