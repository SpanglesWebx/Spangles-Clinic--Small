import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();
import Counter from "../models/Counter.js";
import Patient from "../models/Patient.js";

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const count = await Patient.countDocuments();
    const updated = await Counter.findOneAndUpdate(
      { key: "patient" },
      { $set: { seq: count } },
      { upsert: true, new: true }
    );
    console.log("✅ Counter reset to:", updated.seq);
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
})();

// node scripts/resetCounter.js
