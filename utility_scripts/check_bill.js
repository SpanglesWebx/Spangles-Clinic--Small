import mongoose from "mongoose";
import SaleBill from "./models/SaleBill.js";
import dotenv from "dotenv";

dotenv.config();

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/clinic-db");

  const bills = await SaleBill.find().sort({ createdAt: -1 }).limit(1);
  console.log("Latest SaleBill:");
  console.dir(bills[0].toObject(), { depth: null });

  process.exit(0);
};

run().catch(console.error);
