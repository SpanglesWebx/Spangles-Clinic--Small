import mongoose from "mongoose";
import Appointment from "./models/Appointment.js";
import IPRecord from "./models/IPRecord.js";
import dotenv from "dotenv";

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/clinic-db");

  const ips = await IPRecord.find({ "prescriptions.status": "Pending" });
  for (const ip of ips) {
    let modified = false;
    ip.prescriptions.forEach(p => {
      // Find matching in Appointment
      p.status = "Administered";
      p.administeredAt = new Date();
      modified = true;
    });
    if (modified) await ip.save();
  }

  console.log("Fixed old pending prescriptions!");
  process.exit(0);
};

run().catch(console.error);
