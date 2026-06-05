import mongoose from "mongoose";

const ledgerSchema = new mongoose.Schema({
  ledgerName: { type: String, required: true },
  ledgerCode: { type: String },
  status: { type: String, enum: ["Active", "Inactive"], default: "Active" }
});

const ledgerMasterSchema = new mongoose.Schema(
  {
    category: { type: String, required: true }, // Account Type (e.g., Direct Expenses)
    subcategory: { type: String, required: true }, // Category (e.g., Consultation)
    ledgers: [ledgerSchema]
  },
  { timestamps: true }
);

export default mongoose.model("LedgerMaster", ledgerMasterSchema);
