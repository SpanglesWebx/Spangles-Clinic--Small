import mongoose from "mongoose";

const labCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  description: { type: String, default: "" },
  status: { type: String, enum: ["Active", "Inactive"], default: "Active" }
}, { timestamps: true });

const LabCategory = mongoose.model("LabCategory", labCategorySchema);
export default LabCategory;
