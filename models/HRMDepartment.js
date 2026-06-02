import mongoose from "mongoose";

const hrmDeptSchema = new mongoose.Schema(
  {
    departmentId: { type: String, unique: true },
    name: { type: String, required: true, unique: true },
    description: { type: String },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  },
  { timestamps: true }
);

// Auto-generate departmentId before saving
hrmDeptSchema.pre("save", async function (next) {
  if (this.departmentId) return next();
  const count = await mongoose.model("HRMDepartment").countDocuments();
  this.departmentId = `HRM-DEPT-${String(count + 1).padStart(3, "0")}`;
  next();
});

export default mongoose.model("HRMDepartment", hrmDeptSchema);
