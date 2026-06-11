import mongoose from "mongoose";

const saleItemSchema = new mongoose.Schema(
  {
    productId:   { type: mongoose.Schema.Types.ObjectId, ref: "Stock" },
    productCode: String,
    productName: String,
    batchNumber: String,
    expiryDate:  Date,
    unit:        String,
    mrp:         Number,
    salesPrice:  Number,
    gstPercent:  Number,
    quantity:    Number,          // qty sold (tablets / units)
    discount:    { type: Number, default: 0 },
    taxableAmt:  Number,
    gstAmt:      Number,
    totalAmt:    Number,
  },
  { _id: false }
);

const saleBillSchema = new mongoose.Schema(
  {
    billNo:       { type: String, unique: true, required: true },
    billDate:     { type: Date, default: Date.now },

    // Patient (optional — can be walk-in)
    patientId:    String,
    patientName:  String,
    patientAge:   String,
    patientMobile: String,

    items:        [saleItemSchema],

    subTotal:     Number,
    totalDiscount: Number,
    totalGst:     Number,
    grandTotal:   Number,

    paymentMode:  { type: String, enum: ["Cash", "Card", "UPI", "Bank Transfer", "Cheque", "Other"], default: "Cash" },
    bankAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', default: null },
    amountPaid:   Number,
    balanceAmt:   Number,

    notes:        String,
    status:       { type: String, enum: ["Draft", "Saved", "Cancelled"], default: "Saved" },
    paymentStatus:{ type: String, enum: ["Pending", "Paid"], default: "Pending" },
    payId:        { type: String, default: null }
  },
  { timestamps: true }
);

export default mongoose.model("SaleBill", saleBillSchema);
