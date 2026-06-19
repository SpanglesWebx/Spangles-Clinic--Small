import mongoose from 'mongoose';
import Doctor from '../models/Doctor.js';
import { isEmailUnique } from '../utils/emailValidation.js';
mongoose.connect('mongodb://127.0.0.1:27017/clinic').then(async () => {
  const body = { email: 'test@example.com', doctorName: 'Test', dob: new Date(), age: 30, gender: 'Male', maritalStatus: 'Married', registrationNo: '123', department: 'Cardiology', designation: 'Surgeon', mobile: '1234567890', address: '123 Main St', username: 'testdoc', password: 'password', status: 'Active' };
  const unique = await isEmailUnique(body.email);
  console.log('Is Unique before create?', unique);
  const doc = new Doctor(body);
  await doc.save();
  const uniqueAfter = await isEmailUnique(body.email);
  console.log('Is Unique after create?', uniqueAfter);
  process.exit(0);
});
