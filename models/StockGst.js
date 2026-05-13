import mongoose from "mongoose";

const stockGstSchema = new mongoose.Schema(
  {
    percent: { type: Number, required: true, unique: true }
  },
  { timestamps: true }
);

export default mongoose.model("StockGst", stockGstSchema);
