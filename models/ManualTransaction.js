import mongoose from "mongoose";

const manualTransactionSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, default: Date.now },
    type: { type: String, enum: ["Income", "Expense", "Transfer"], required: true },
    category: { type: String, required: true }, // e.g., "Owner Investment", "Bank Deposit", "Miscellaneous Income"
    amount: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ["Cash", "Cash on Hands", "Card", "UPI", "Bank Transfer", "Petty Cash", "Other", "Cheque"],
      default: "Cash",
    },
    referenceNo: { type: String, default: "" }, // Cheque number, UPI ref, etc.
    description: { type: String, default: "" },
    bankAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "BankAccount", default: null },
  },
  { timestamps: true }
);

export default mongoose.model("ManualTransaction", manualTransactionSchema);
