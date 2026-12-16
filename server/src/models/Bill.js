const mongoose = require('mongoose');

const billItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const billSchema = new mongoose.Schema(
  {
    admission: { type: mongoose.Schema.Types.ObjectId, ref: 'Admission', required: true, unique: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
    items: [billItemSchema], // itemised charges: room, medicines, lab, etc.
    total: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    // balance and status are always recomputed on the server, never trusted
    // from the client. Discharge checks balance > 0.
    balance: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Pending', 'Partially Paid', 'Settled'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

// Keep total/balance/status consistent whenever a bill is saved.
billSchema.pre('save', function recompute(next) {
  this.total = this.items.reduce((sum, item) => sum + item.amount, 0);
  this.balance = Math.max(this.total - this.paidAmount, 0);
  if (this.balance === 0) this.status = 'Settled';
  else if (this.paidAmount > 0) this.status = 'Partially Paid';
  else this.status = 'Pending';
  next();
});

module.exports = mongoose.model('Bill', billSchema);
