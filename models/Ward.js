import mongoose from "mongoose";

const unitSchema = new mongoose.Schema(
  {
    unitId: { type: String, unique: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['Ward', 'NurseDuty', 'HRMDuty'], default: 'Ward' },
    status: { type: String, default: "Active" },
  },
  { timestamps: true }
);

unitSchema.index({ name: 1, type: 1 }, { unique: true });

export default mongoose.model("Ward", unitSchema);
