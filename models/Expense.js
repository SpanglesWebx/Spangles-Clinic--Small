import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema(
  {
    expenseId: { type: String, unique: true }, // e.g. EXP-0001
    title: { type: String, required: true },
    category: {
      type: String,
      enum: ["Rent", "Utilities", "Maintenance", "Software", "Miscellaneous"],
      default: "Miscellaneous",
    },
    amount: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ["Cash", "Card", "UPI", "Bank Transfer", "Petty Cash", "Other"],
      default: "Cash",
    },
    date: { type: Date, default: Date.now },
    remarks: { type: String, default: "" },
    status: { type: String, enum: ["Paid", "Pending"], default: "Paid" },
  },
  { timestamps: true }
);

export default mongoose.model("Expense", expenseSchema);
