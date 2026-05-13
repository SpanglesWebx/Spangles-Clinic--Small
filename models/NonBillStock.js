import mongoose from "mongoose";

const nonBillStockSchema = new mongoose.Schema(
  {
    productCode: { type: String, unique: true, required: true },
    productName: { type: String, required: true },
    genericName: String,
    hsnCode: String,
    category: String,
    strengthMg: String,
    unit: String,

    lowStock: Number,

        // 👇 ADD THIS
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    // Batch & pricing
    batchNumber: String,
    expiryDate: Date,
    stockedDate: Date,

    purchasePrice: Number,     // ✅ ADD
    salesPrice: Number,        // ✅ ADD
    mrp: Number,               // ✅ ADD
    gstPercent: Number,        // ✅ ADD

    quantity: Number,          // (This IS your "Total Quantity")

    expiryAlertValue: Number,  // ✅ ADD
    expiryAlertUnit: {
      type: String,
      enum: ["days", "weeks", "months"],
      default: "months",
    },
  },
  { timestamps: true }
);

export default mongoose.model("NonBillStock", nonBillStockSchema);
