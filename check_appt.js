import mongoose from "mongoose";
import Appointment from "./models/Appointment.js";
import dotenv from "dotenv";

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/clinic-db");

  // find appointment that had the Caffeine prescription
  const appt = await Appointment.findOne({ "patient.patientId": "PT0002", "patient.patientType": "In Patient" }).sort({ createdAt: -1 });
  console.log("Appointment:");
  console.dir(appt, { depth: null });

  process.exit(0);
};

run().catch(console.error);
