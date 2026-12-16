const Patient = require('../models/Patient');

// UHID format: UHID-2026-0001. Sequence = patients registered this year + 1.
// Simple and readable; unique index on uhid protects against duplicates.
async function generateUHID() {
  const year = new Date().getFullYear();
  const start = new Date(year, 0, 1);
  const count = await Patient.countDocuments({ createdAt: { $gte: start } });
  return `UHID-${year}-${String(count + 1).padStart(4, '0')}`;
}

module.exports = { generateUHID };
