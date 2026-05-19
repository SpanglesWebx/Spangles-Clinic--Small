import mongoose from "mongoose";

// ─────────────────────────────────────────────
// MASTER LOOKUP SCHEMAS
// ─────────────────────────────────────────────

const stockCategorySchema = new mongoose.Schema(
  { name: { type: String, required: true, unique: true, uppercase: true } },
  { timestamps: true }
);

const stockUnitSchema = new mongoose.Schema(
  { name: { type: String, required: true, unique: true, uppercase: true } },
  { timestamps: true }
);

const stockStrengthSchema = new mongoose.Schema(
  { value: { type: String, required: true, unique: true } },
  { timestamps: true }
);

const stockGstSchema = new mongoose.Schema(
  { percent: { type: Number, required: true, unique: true } },
  { timestamps: true }
);

const stockGenericNameSchema = new mongoose.Schema(
  { name: { type: String, required: true, unique: true } },
  { timestamps: true }
);

const stockHsnCodeSchema = new mongoose.Schema(
  { code: { type: String, required: true, unique: true } },
  { timestamps: true }
);

// ─────────────────────────────────────────────
// BILLABLE STOCK SCHEMA
// ─────────────────────────────────────────────

const batchSchema = new mongoose.Schema(
  {
    batchNumber:   String,
    expiryDate:    Date,
    purchasePrice: Number,
    salesPrice:    Number,
    mrp:           Number,
    gstPercent:    Number,
    discount:      Number,
    free:          Number,
    quantity:      Number,
    stockedDate:   Date,
  },
  { _id: false }
);

const stockSchema = new mongoose.Schema(
  {
    productCode: { type: String, unique: true, required: true },
    productName: { type: String, required: true },
    genericName:  String,
    hsnCode:      String,
    category:     String,
    strengthMg:   String,
    unit:         String,
    lowStock:     Number,

    expiryAlertValue: Number,
    expiryAlertUnit:  String,
    unitsPerStrip:    Number,

    status: {
      type:    String,
      enum:    ["Active", "Inactive"],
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
    batchNumber:   String,
    expiryDate:    Date,
    stockedDate:   Date,
    purchasePrice: Number,
    salesPrice:    Number,
    mrp:           Number,
    gstPercent:    Number,
    quantity:      Number,
    stripCount:    Number,
    status: {
      type:    String,
      enum:    ["Active", "Inactive"],
      default: "Active",
    },
  },
  { timestamps: true }
);

const nonBillStockSchema = new mongoose.Schema(
  {
    productCode: { type: String, required: true, unique: true },
    productName: { type: String, required: true },
    genericName:  String,
    hsnCode:      String,
    category:     String,
    unit:         String,
    lowStock:     Number,
    unitsPerStrip: Number,

    status: {
      type:    String,
      enum:    ["Active", "Inactive"],
      default: "Active",
    },

    expiryAlertValue: Number,
    expiryAlertUnit: {
      type:    String,
      enum:    ["days", "weeks", "months"],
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

export const StockCategory   = mongoose.model("StockCategory",   stockCategorySchema);
export const StockUnit       = mongoose.model("StockUnit",       stockUnitSchema);
export const StockStrength   = mongoose.model("StockStrength",   stockStrengthSchema);
export const StockGst        = mongoose.model("StockGst",        stockGstSchema);
export const StockGenericName = mongoose.model("StockGenericName", stockGenericNameSchema);
export const StockHsnCode    = mongoose.model("StockHsnCode",    stockHsnCodeSchema);
export const NonBillStock    = mongoose.model("NonBillStock",    nonBillStockSchema);

export default mongoose.model("Stock", stockSchema);
