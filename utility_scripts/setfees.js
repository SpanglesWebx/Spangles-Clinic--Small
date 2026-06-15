import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Doctor from './models/Doctor.js';

dotenv.config();

const uri = process.env.MONGO_URI || "mongodb://santhoshaslin_db_user:yemdBK6IJLHCIALv@ac-j8fgddm-shard-00-00.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-01.cldxjm4.mongodb.net:27017,ac-j8fgddm-shard-00-02.cldxjm4.mongodb.net:27017/Clinic?ssl=true&authSource=admin";
mongoose.connect(uri).then(async () => {
  await Doctor.updateMany({ department: { $regex: /anesth/i } }, { $set: { anesthesiaFeePerCase: 5000 } });
  await Doctor.updateMany({ department: { $not: { $regex: /anesth/i } } }, { $set: { surgeryFeePerCase: 10000 } });
  console.log('Updated doctors');
  mongoose.disconnect();
});
