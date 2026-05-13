import mongoose from "mongoose";

const deptSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    status: { type: String, default: "Active" },
  },
  { timestamps: true }
);

export default mongoose.model("DoctorDepartment", deptSchema);
