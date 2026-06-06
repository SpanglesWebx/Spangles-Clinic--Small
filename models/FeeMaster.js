import mongoose from "mongoose";

const feeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    type: { type: String, enum: ['Anesthesia Drug', 'OT Room Charge', 'Consumable', 'Surgery', 'Other'], default: 'Anesthesia Drug' },
    amount: { type: Number, required: true },
    status: { type: String, default: 'Active' },
  },
  { timestamps: true }
);

export default mongoose.model("FeeMaster", feeSchema);
