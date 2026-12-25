require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Patient = require('./models/Patient');
const Doctor = require('./models/Doctor');
const Bed = require('./models/Bed');
const Appointment = require('./models/Appointment');
const Admission = require('./models/Admission');
const Bill = require('./models/Bill');
const Consultation = require('./models/Consultation');
const { generateUHID } = require('./utils/uhid');

// Demo data only — safe to re-run. Clears the collections it seeds.
// Run: npm run seed
// WARNING: creates demo accounts with well-known passwords (admin123 etc.).
// NEVER run against a real/production database — guarded below.
if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed demo data in production (NODE_ENV=production).');
  process.exit(1);
}
async function seed() {
  await connectDB();
  await Promise.all([
    User.deleteMany({}),
    Patient.deleteMany({}),
    Doctor.deleteMany({}),
    Bed.deleteMany({}),
    Appointment.deleteMany({}),
    Admission.deleteMany({}),
    Bill.deleteMany({}),
    Consultation.deleteMany({}),
  ]);

  await User.create([
    { name: 'Ayushi Singh (Admin)', email: 'admin@hims.demo', password: 'admin123', role: 'admin' },
    { name: 'Reception Desk', email: 'reception@hims.demo', password: 'reception123', role: 'reception' },
  ]);

  const doctors = await Doctor.create([
    { name: 'Dr. Meera Sharma', specialization: 'General Physician', department: 'Medicine', phone: '9811001001', consultationFee: 600 },
    { name: 'Dr. Arjun Patel', specialization: 'Orthopaedics', department: 'Orthopaedics', phone: '9811001002', consultationFee: 800 },
    { name: 'Dr. Sana Khan', specialization: 'Paediatrics', department: 'Paediatrics', phone: '9811001003', consultationFee: 700 },
    { name: 'Dr. Vikram Rao', specialization: 'Cardiology', department: 'Cardiology', phone: '9811001004', consultationFee: 1200 },
  ]);

  await Bed.create([
    { bedNumber: 'GW-101', ward: 'General Ward', type: 'General', dailyRate: 1500 },
    { bedNumber: 'GW-102', ward: 'General Ward', type: 'General', dailyRate: 1500 },
    { bedNumber: 'GW-103', ward: 'General Ward', type: 'General', dailyRate: 1500 },
    { bedNumber: 'GW-104', ward: 'General Ward', type: 'General', dailyRate: 1500 },
    { bedNumber: 'SP-201', ward: 'Semi-Private', type: 'Semi-Private', dailyRate: 3000 },
    { bedNumber: 'SP-202', ward: 'Semi-Private', type: 'Semi-Private', dailyRate: 3000 },
    { bedNumber: 'PV-301', ward: 'Private Wing', type: 'Private', dailyRate: 5500 },
    { bedNumber: 'PV-302', ward: 'Private Wing', type: 'Private', dailyRate: 5500 },
    { bedNumber: 'ICU-01', ward: 'ICU', type: 'ICU', dailyRate: 9000 },
    { bedNumber: 'ICU-02', ward: 'ICU', type: 'ICU', dailyRate: 9000 },
  ]);

  const demoPatients = [
    { name: 'Ramesh Gupta', age: 54, gender: 'Male', phone: '9876543210', address: 'Pratap Vihar, Ghaziabad', bloodGroup: 'B+' },
    { name: 'Priya Verma', age: 29, gender: 'Female', phone: '9876543211', address: 'Indirapuram, Ghaziabad', bloodGroup: 'O+' },
    { name: 'Mohd. Faizan', age: 8, gender: 'Male', phone: '9876543212', address: 'Raj Nagar, Ghaziabad', bloodGroup: 'A+' },
    { name: 'Sunita Devi', age: 67, gender: 'Female', phone: '9876543213', address: 'Vaishali, Ghaziabad', bloodGroup: 'AB+' },
  ];
  for (const p of demoPatients) {
    // Sequential so UHIDs come out as 0001, 0002, ...
    await Patient.create({ ...p, uhid: await generateUHID() });
  }

  console.log('Seed complete.');
  console.log('Demo logins: admin@hims.demo / admin123 | reception@hims.demo / reception123');
  console.log(`Doctors: ${doctors.length}, Beds: 10, Patients: ${demoPatients.length}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
