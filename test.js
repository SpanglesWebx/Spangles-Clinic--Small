
import('mongoose').then(async (mongoose) => {
  await mongoose.connect('mongodb+srv://santhoshaslin_db_user:yemdBK6IJLHCIALv@clinic.cldxjm4.mongodb.net/Clinic?appName=Clinic');
  const Appt = mongoose.model('Appointment', new mongoose.Schema({}, { strict: false }));
  const appts = await Appt.find({ tokenNo: { $in: ['TK0003', 'TK0004', 'TK0005'] } }).sort({ _id: -1 });
  console.log(JSON.stringify(appts, null, 2));
  process.exit(0);
});

