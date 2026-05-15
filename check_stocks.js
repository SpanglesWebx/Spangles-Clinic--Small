import mongoose from "mongoose";
import dotenv from "dotenv";
import NonBillStock from "./models/NonBillStock.js";

dotenv.config();

async function check() {
  await mongoose.connect(process.env.MONGO_URI);
  const stocks = await NonBillStock.find({}, { _id: 1, productCode: 1 });
  console.log("Found Stocks:", JSON.stringify(stocks, null, 2));
  await mongoose.disconnect();
}

check();
