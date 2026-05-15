import mongoose from "mongoose";
import dotenv from "dotenv";
import { NonBillStock } from "../models/Stock.js";

dotenv.config();

async function check() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const stocks = await NonBillStock.find({}).limit(5);
    console.log("Samples:", JSON.stringify(stocks, null, 2));
    
    const count = await NonBillStock.countDocuments();
    console.log("Total Count:", count);
    
    await mongoose.disconnect();
  } catch (e) {
    console.error(e);
  }
}

check();
