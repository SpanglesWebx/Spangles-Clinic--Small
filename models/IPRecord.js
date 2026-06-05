import mongoose from "mongoose";

const ipRecordSchema = new mongoose.Schema(
  {
    ipNumber: { type: String, required: true, unique: true }, // e.g. IP-PAT123
    patientId: { type: String, required: true },
    status: { type: String, enum: ['Admitted', 'Discharged'], default: 'Admitted' },
    roomNo: { type: String, default: null },
    ward: { type: String, default: null },
    
    vitals: [
      {
        time: String,
        bp: String,
        pulse: String,
        temp: String,
        spo2: String,
        recordedAt: { type: Date, default: Date.now }
      }
    ],
    rounds: [
      {
        time: String,
        doctor: String,
        notes: String,
        recordedAt: { type: Date, default: Date.now }
      }
    ],
    treatments: [
      {
        time: String,
        item: String,
        cost: Number,
        recordedAt: { type: Date, default: Date.now }
      }
    ],
    prescriptions: [
      {
        medicineName: String,
        dosage: String,
        routine: String,
        duration: String,
        status: { type: String, enum: ['Pending', 'Administered'], default: 'Pending' },
        administeredAt: Date,
        recordedAt: { type: Date, default: Date.now }
      }
    ],
    labRequests: [
      {
        testName: String,
        status: { type: String, enum: ['Pending', 'Completed'], default: 'Pending' },
        results: String,
        recordedAt: { type: Date, default: Date.now }
      }
    ],

    discharge: {
      date: Date,
      summary: String,
      medications: [
        {
          name: String,
          dosage: String,
          frequency: String,
          duration: String
        }
      ],
      totalCost: Number,
      discount: Number,
      paymentMode: String,
      bankAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', default: null }
    }
  },
  { timestamps: true }
);

export default mongoose.model("IPRecord", ipRecordSchema);
