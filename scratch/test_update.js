import mongoose from "mongoose";
import dotenv from "dotenv";
import { NonBillStock } from "../models/Stock.js";

dotenv.config();

async function testUpdate() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const stock = await NonBillStock.findOne({ productCode: "N-PRD0001" });
    if (stock) {
      console.log("Old Status:", stock.batches[0].status);
      stock.batches[0].status = stock.batches[0].status === "Active" ? "Inactive" : "Active";
      await stock.save();
      
      const updated = await NonBillStock.findOne({ productCode: "N-PRD0001" });
      console.log("New Status:", updated.batches[0].status);
    }
    await mongoose.disconnect();
  } catch (e) {
    console.error(e);
  }
}

testUpdate();
