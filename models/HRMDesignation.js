import mongoose from "mongoose";

const hrmDesignationSchema = new mongoose.Schema(
  {
    designationId: { type: String, unique: true },
    name: { type: String, required: true },
    department: { type: String, required: true }, // HRM Department name
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  },
  { timestamps: true }
);

// Auto-generate designationId before saving
hrmDesignationSchema.pre("save", async function (next) {
  if (this.designationId) return next();
  const count = await mongoose.model("HRMDesignation").countDocuments();
  this.designationId = `HRM-DES-${String(count + 1).padStart(3, "0")}`;
  next();
});

// Unique designation name per department
hrmDesignationSchema.index({ name: 1, department: 1 }, { unique: true });

export default mongoose.model("HRMDesignation", hrmDesignationSchema);
