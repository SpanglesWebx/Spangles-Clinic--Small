import mongoose from "mongoose";

const stockUnitSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, uppercase: true }
  },
  { timestamps: true }
);

export default mongoose.model("StockUnit", stockUnitSchema);
