import mongoose from "mongoose";



// ─────────────────────────────────────────────
// BILLABLE STOCK SCHEMA
// ─────────────────────────────────────────────

const batchSchema = new mongoose.Schema(
  {
    batchNumber: String,
    expiryDate: Date,
    purchasePrice: Number,
    salesPrice: Number,
    tabletRate: Number,
    mrp: Number,
    gstPercent: Number,
    discount: Number,
    free: Number,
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
    unitsPerStrip: Number,

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    batches: [batchSchema],
  },
  { timestamps: true }
);

// ─────────────────────────────────────────────
// NON-BILLABLE STOCK SCHEMA
// ─────────────────────────────────────────────

const nonBillBatchSchema = new mongoose.Schema(
  {
    batchNumber: String,
    expiryDate: Date,
    stockedDate: Date,
    purchasePrice: Number,
    salesPrice: Number,
    mrp: Number,
    gstPercent: Number,
    quantity: Number,
    stripCount: Number,
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  { timestamps: true }
);

const nonBillStockSchema = new mongoose.Schema(
  {
    productCode: { type: String, required: true, unique: true },
    productName: { type: String, required: true },
    genericName: String,
    hsnCode: String,
    category: String,
    unit: String,
    lowStock: Number,
    unitsPerStrip: Number,

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },

    expiryAlertValue: Number,
    expiryAlertUnit: {
      type: String,
      enum: ["days", "weeks", "months"],
      default: "months",
    },

    batches: [nonBillBatchSchema],
  },
  { timestamps: true }
);

// We now use a unique productCode at the document level.
// Compound index is no longer needed on the main document since batches are embedded.
// However, if we want batchNumber to be unique within a product, we'd handle that in logic
// or use a different schema approach. But for now, we follow the "array order" requirement.


// Automated cleanup: Drop the old single-field unique index if it exists
mongoose.connection.once('open', async () => {
  try {
    const col = mongoose.connection.collection("nonbillstocks");
    const indexes = await col.indexes();
    if (indexes.find(i => i.name === "productCode_1")) {
      await col.dropIndex("productCode_1");
      console.log("Successfully dropped legacy unique index: productCode_1");
    }
  } catch (err) {
    // Index might already be gone or collection doesn't exist yet
  }
});

// ─────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────


export const NonBillStock = mongoose.model("NonBillStock", nonBillStockSchema);

export const Category = mongoose.model("Category", new mongoose.Schema({ name: { type: String, required: true, unique: true } }));
export const GenericName = mongoose.model("GenericName", new mongoose.Schema({ name: { type: String, required: true, unique: true } }));
export const HsnCode = mongoose.model("HsnCode", new mongoose.Schema({ code: { type: String, required: true, unique: true } }));
export const Gst = mongoose.model("Gst", new mongoose.Schema({ percent: { type: Number, required: true, unique: true } }));
export const Unit = mongoose.model("Unit", new mongoose.Schema({ name: { type: String, required: true, unique: true } }));

export default mongoose.model("Stock", stockSchema);
