import mongoose from "mongoose";

const labRequestSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true }, // REQ-XXXX
  appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: false },
  labTestId: { type: mongoose.Schema.Types.ObjectId, required: false },
  patientId: { type: String }, // Walk-in or Patient ID string
  patientName: { type: String, required: true },
  age: { type: String },
  gender: { type: String },
  doctorName: { type: String },
  testCode: { type: String, required: true },
  testName: { type: String, required: true },
  price: { type: Number, required: true },
  sample: { type: String },
  ledgerCategory: { type: String }, // To map to ledger
  status: { type: String, default: "Pending" }, // Pending, Sample Collected, Resulted, Completed
  requestedDate: { type: Date, default: Date.now },
  visitId: { type: String },
  payId: { type: String },
  orderId: { type: String },
  paymentMode: { type: String, default: "Cash" },
  bankAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', default: null },
  resultValue: { type: String },
  resultFlag: { type: String },
  subResults: [
    {
      name: String,
      value: String,
      flag: String,
      refRange: String,
      unit: String
    }
  ],
  completedDate: { type: Date },
  notes: { type: String },
  importedId: { type: String } // To prevent double import from appointment
}, { timestamps: true });

const LabRequest = mongoose.model("LabRequest", labRequestSchema);
export default LabRequest;
