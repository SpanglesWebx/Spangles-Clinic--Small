import mongoose from "mongoose";
import dotenv from "dotenv";
import { NonBillStock } from "../models/Stock.js";

dotenv.config();

async function check() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const stocks = await NonBillStock.find({});
    
    console.log("--- NonBillStock Report ---");
    stocks.forEach(s => {
      console.log(`Product: ${s.productName} (${s.productCode})`);
      console.log(`  Top-level Batch: ${s.batchNumber} | Qty: ${s.quantity}`);
      console.log(`  Batches Array (${s.batches.length}):`);
      s.batches.forEach((b, i) => {
        console.log(`    [${i}] ${b.batchNumber} | Qty: ${b.quantity} | Status: ${b.status}`);
      });
    });
    
    await mongoose.disconnect();
  } catch (e) {
    console.error(e);
  }
}

check();
