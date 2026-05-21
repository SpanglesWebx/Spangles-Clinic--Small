import mongoose from "mongoose";

const designationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    status: { type: String, default: "Active" },
  },
  { timestamps: true }
);

export default mongoose.model("Designation", designationSchema);
