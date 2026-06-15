import mongoose from "mongoose";

const ipAdmissionSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  admissionDate: { type: Date, default: Date.now },
  dischargeDate: { type: Date },
  status: { type: String, default: 'Admitted', enum: ['Admitted', 'Discharged'] },
  reason: { type: String },
  dischargeSummary: {
    conditionAtDischarge: { type: String },
    advice: { type: String },
    nextReviewDate: { type: Date }
  },
  billing: {
    totalDays: { type: Number, default: 0 },
    roomCharge: { type: Number, default: 0 },
    extraCharges: [{
      chargeName: String,
      amount: Number
    }],
    totalAmount: { type: Number, default: 0 },
    paymentStatus: { type: String, default: 'Pending', enum: ['Pending', 'Paid'] },
    payId: { type: String, default: null },
    paymentMode: { type: String, default: 'Cash' },
    bankAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', default: null }
  }
}, { timestamps: true });

export default mongoose.model('IPAdmission', ipAdmissionSchema);
