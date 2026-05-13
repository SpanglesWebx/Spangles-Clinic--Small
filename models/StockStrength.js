import mongoose from "mongoose";

const stockStrengthSchema = new mongoose.Schema(
  {
    value: { type: String, required: true, unique: true }
  },
  { timestamps: true }
);

export default mongoose.model("StockStrength", stockStrengthSchema);
