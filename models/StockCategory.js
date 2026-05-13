import mongoose from "mongoose";

const stockCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, uppercase: true }
  },
  { timestamps: true }
);

export default mongoose.model("StockCategory", stockCategorySchema);
