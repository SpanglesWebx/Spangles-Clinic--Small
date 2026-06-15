
const mongoose = require('mongoose');
mongoose.connect('mongodb+srv://santhoshaslin_db_user:yemdBK6IJLHCIALv@clinic.cldxjm4.mongodb.net/Clinic?appName=Clinic').then(async () => {
  const Appt = mongoose.model('Appointment', new mongoose.Schema({}, { strict: false }));
  const dateStr = '2026-05-21';
  const start = new Date(dateStr + 'T00:00:00.000Z');
  const end = new Date(dateStr + 'T23:59:59.999Z');
  const sameDayAppt = await Appt.findOne({
    'patient.patientId': 'PT0002',
    appointmentDate: { $gte: start, $lte: end },
    visitId: { $exists: true, $ne: null }
  }).sort({ createdAt: -1 });
  console.log('SAME DAY APPT:', sameDayAppt);
  process.exit(0);
}).catch(console.error);

