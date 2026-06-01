import mongoose from "mongoose";

const poItemSchema = new mongoose.Schema(
  {
    productCode: String,
    productName: String,
    hsn: String,
    category: String,
    unit: String,
    unitsPerStrip: Number,
    stripCount: Number,
    quantity: Number,      // Total Qty
    rate: Number,          // Purchase Price per strip or unit
    total: Number,         // Amount
  },
  { _id: false }
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    poNumber: {
      type: String,
      unique: true,
      required: true,
    },
    supplier: {
      type: String, // Kept as string to align with current frontend logic
      required: true,
    },
    orderDate: {
      type: Date,
      default: Date.now,
    },
    expectedDate: {
      type: Date,
    },
    items: [poItemSchema],
    totalAmount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["Draft", "Sent", "Verified"],
      default: "Draft",
    },
    isAuto: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
    },
  },
  { timestamps: true }
);

export default mongoose.model("PurchaseOrder", purchaseOrderSchema);
