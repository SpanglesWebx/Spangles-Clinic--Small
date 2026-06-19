import mongoose from 'mongoose';
import Doctor from '../models/Doctor.js';
mongoose.connect('mongodb://127.0.0.1:27017/clinic').then(async () => {
  const docs = await Doctor.find({}, 'email');
  console.log(docs);
  process.exit(0);
});
