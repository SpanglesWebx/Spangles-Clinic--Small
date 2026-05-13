import mongoose from "mongoose";

const batchSchema = new mongoose.Schema(
  {
    batchNumber: String,
    expiryDate: Date,
    purchasePrice: Number,
    salesPrice: Number,
    mrp: Number,
    gstPercent: Number,
    discount: Number,   // ✅ ADD
    free: Number,       // ✅ ADD
    quantity: Number,
    stockedDate: Date,
  },
  { _id: false }
);

const stockSchema = new mongoose.Schema(
  {
    productCode: { type: String, unique: true, required: true },
    productName: { type: String, required: true },
    genericName: String,
    hsnCode: String,
    category: String,
    strengthMg: String,
    unit: String,
    lowStock: Number,

    expiryAlertValue: Number,
    expiryAlertUnit: String,

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    // ✅ MULTI-BATCH
    batches: [batchSchema],
  },
  { timestamps: true }
);

export default mongoose.model("Stock", stockSchema);

