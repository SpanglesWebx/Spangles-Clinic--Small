import mongoose from "mongoose";


const purchaseItemSchema = new mongoose.Schema(
  {
    productCode: String,          // PRO CODE
    productName: String,          // MED NAME
    hsn: String,                  // HSN
    category: String,             // CATEGORY
    genericName: String,          // GENERIC NAME

    batchNumber: String,          // BATCH NO
    expiryDate: Date,             // EXP DATE

    qty: Number,                  // QTY
    unitsPerStrip: Number,        // Units Per Strip (Unit size)
    stripCount: Number,           // Number of strips
    free: Number,                 // FREE
    unit: String,                 // UNIT
    totalQty: Number,             // T.QTY

    purchasePrice: Number,        // PURCHASE RATE (cost per strip)
    salePrice: Number,            // SALE PRICE PER STRIP (P. STRIP)
    tabletRate: Number,           // SALE PRICE PER UNIT/TABLET (S.PRICE)
    mrp: Number,                  // MRP
    discount: Number,             // DIS %
    gstPercent: Number,           // GST %

    salesValue: Number,           // PURCHASE VALUE (cost × strips)
    gstValue: Number,             // GST AMOUNT
    totalAmount: Number,          // FINAL AMOUNT
  },
  { _id: false }
);


const purchaseSchema = new mongoose.Schema(
  {
    /* 🔹 PURCHASE ID */
    purchaseOrderNo: {
      type: String,
      unique: true,
      required: true,
    },

    /* 🔹 SUPPLIER */
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },

    supplierCode: String,
    supplierName: String,
    supplierPhone: String,

    /* 🔹 INVOICE */
    invoiceNumber: String,
    invoiceDate: Date,
    deliveryDate: Date,

    /* 🔹 ITEMS */
    items: [purchaseItemSchema],

    /* 🔹 AMOUNT */
    totalItems: { type: Number, default: 0 },
    billAmount: { type: Number, default: 0 },
    paymentStatus: { type: String, default: "Unpaid" },
    paidAmount: { type: Number, default: 0 },
    paymentMode: { type: String, default: "Cash" },
    bankAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', default: null },

    /* 🔹 STATUS */
    status: {
      type: String,
      enum: ["Draft", "Sent", "Received"],
      default: "Draft"
    },
  },
  { timestamps: true }
);

export default mongoose.model("Purchase", purchaseSchema);
