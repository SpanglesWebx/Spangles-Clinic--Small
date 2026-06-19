import mongoose from 'mongoose';
import { isEmailUnique } from '../utils/emailValidation.js';
mongoose.connect('mongodb://localhost:27017/clinic', {}).then(async () => {
  console.log(await isEmailUnique('aslinsanthosh@gmail.com'));
  process.exit(0);
});
