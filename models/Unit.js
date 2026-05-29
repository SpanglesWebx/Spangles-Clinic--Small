import mongoose from "mongoose";

const unitSchema = new mongoose.Schema(
  {
    unitId: { type: String, unique: true },
    name: { type: String, required: true, unique: true },
    status: { type: String, default: "Active" },
  },
  { timestamps: true }
);

export default mongoose.model("Unit", unitSchema);
