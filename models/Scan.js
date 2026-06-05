import mongoose from "mongoose";

const scanCatalogSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  department: { type: String, required: true },
  type: { type: String, required: true },
  price: { type: Number, required: true, default: 0 }
}, { timestamps: true });

const scanRequestSchema = new mongoose.Schema({
  id: { type: String },                          // friendly ID like SCAN-1234
  appointmentId: { type: String },               // appointment reference
  scanId: { type: String },                      // scan sub-doc _id from appointment
  patientId: { type: String },                   // patient ID string e.g. PT0012
  patientName: { type: String, required: true },
  age: { type: String },
  gender: { type: String },
  doctorName: { type: String },
  scanCatalogId: { type: mongoose.Schema.Types.ObjectId, ref: "ScanCatalog" },
  scanName: { type: String, required: true },
  scanCode: { type: String },
  department: { type: String },
  price: { type: Number, default: 0 },
  status: { type: String, enum: ["Pending Billing", "Pending", "Sample Collected", "Completed", "Cancelled"], default: "Pending Billing" },
  requestedDate: { type: Date, default: Date.now },
  visitId: { type: String },
  payId: { type: String },
  orderId: { type: String },
  paymentMode: { type: String, default: "Cash" },
  bankAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', default: null },
  resultDate: { type: Date },
  findings: { type: String, default: "" },
  importedId: { type: String, unique: true, sparse: true }  // for deduplication
}, { timestamps: true });

export const ScanCatalog = mongoose.model("ScanCatalog", scanCatalogSchema);
export const ScanBill = mongoose.model("ScanRequest", scanRequestSchema);

