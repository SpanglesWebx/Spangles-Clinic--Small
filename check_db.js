import mongoose from "mongoose";
import Appointment from "./models/Appointment.js";
import IPRecord from "./models/IPRecord.js";
import dotenv from "dotenv";

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/clinic-db");

  const appts = await Appointment.find({ "prescriptions.status": "Pending" }).select("ipNumber patient prescriptions");
  console.log("Appointments with Pending Prescriptions:");
  console.dir(appts, { depth: null });

  const ips = await IPRecord.find({ "prescriptions.status": "Pending" }).select("ipNumber prescriptions");
  console.log("\nIPRecords with Pending Prescriptions:");
  console.dir(ips, { depth: null });

  process.exit(0);
};

run().catch(console.error);
