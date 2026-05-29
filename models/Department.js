import mongoose from "mongoose";

const deptSchema = new mongoose.Schema(
  {
    departmentId: { type: String, unique: true },
    name: { type: String, required: true, unique: true },
    status: { type: String, default: "Active" },
  },
  { timestamps: true }
);

export default mongoose.model("Department", deptSchema);
