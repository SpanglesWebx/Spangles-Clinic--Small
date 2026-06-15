// D:\WebX-Clinic-Management-Backend\backend\models\Appointment.js
import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    appointmentId: { type: String, unique: true }, // e.g. AP0001
    visitId: { type: String }, // e.g. VID-0001
    ipNumber: { type: String, unique: true, sparse: true }, // e.g. IP-1001, for admissions
    tokenNo: { type: String },                     // e.g. KT0001

    patient: {
      patientId: String,
      patientName: String,
      patientType: String,
      mobile: String,
      age: Number,
      gender: String,          // ⭐ ADD
      bloodGroup: String
    },

    doctor: {
      doctorId: String,
      doctorName: String,
      department: String,
    },

    appointmentDate: { type: Date, required: true },

    timeSlot: {
      type: String,
      required: function () {
        const today = new Date().toLocaleDateString("en-CA", {
          timeZone: "Asia/Kolkata",
        });

        const apptDate = new Date(this.appointmentDate).toLocaleDateString(
          "en-CA",
          { timeZone: "Asia/Kolkata" }
        );

        // Require only for future dates
        return apptDate !== today;
      },
    },

    // ⭐ NEW: structured vitals (what OP Nurse enters)
    vitals: {
      temperatureValue: String,   // e.g. "98.6"
      temperatureUnit: { type: String, default: "C" }, // "C" or "F"
      pulseRate: String,          // e.g. "76"
      bloodPressure: String,      // e.g. "120/80"
      heightValue: String,        // e.g. "170"
      heightUnit: { type: String, default: "cm" }, // "cm" / "ft"
      weightValue: String,        // e.g. "70"
      weightUnit: { type: String, default: "kg" }, // "kg" / "g" / "lb"
      symptoms: [String],           // text
    },

    reason: [{ type: String }],
    notes: { type: String },
    consultationFee: { type: Number, default: 0 },
    paymentMode: { type: String, default: "Cash" },
    bankAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', default: null },
    paymentStatus: { type: String, default: "Pending" },
    payId: { type: String },

    status: {
      type: String,
      enum: ["Register", "Yet to Consult", "On Consultation", "Consulted"],
      default: "Register",
    },

    diagnosis: [
      {
        _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
        uploadedTime: { type: Date },
        type: { type: String },
        notes: { type: String },
        createdAt: { type: Date, default: Date.now },
      }
    ],
    diagnosisDescription: { type: String },
    labDescription: { type: String },
    labTests: [
      {
        _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
        uploadedTime: { type: Date },
        testName: { type: String },
        notes: { type: String },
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
        status: { type: String, default: "Pending" },
        completedDate: { type: Date },
        createdAt: { type: Date, default: Date.now },
      }
    ],
    scans: [
      {
        _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
        uploadedTime: { type: Date },
        name: { type: String },
        notes: { type: String },
        status: { type: String, default: "Pending" },
        completedDate: { type: Date },
        createdAt: { type: Date, default: Date.now },
      }
    ],
    // ... inside appointmentSchema definition, near diagnosis:
    prescriptions: [
      {
        _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
        uploadedTime: { type: Date },
        category: String,        // 'Tablet' | 'Syrup' | 'Injection'
        medicineName: String,
        strength: String,        // e.g. '500mg' or '2ml'
        duration: {
          days: String,      // "7"
          timing: String     // "After Meals"
        },
        routine: String,         // e.g. 'Thrice Daily'
        custom: {                // optional custom dosing
          preset: String,
          morning: String,
          afternoon: String,
          evening: String,
          night: String
        },
        status: { type: String, enum: ['Pending', 'Dispensed'], default: 'Pending' },
        administeredAt: Date,
        createdAt: { type: Date, default: Date.now }
      }
    ],


    services: [
      {
        _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
        serviceName: { type: String },
        fee: { type: Number },
        createdAt: { type: Date, default: Date.now },
      }
    ],

    nextVisit: {
      date: { type: String, default: "" },
      notes: { type: String, default: "" },
    },

  },
  { timestamps: true }
);

export default mongoose.models.Appointment || mongoose.model("Appointment", appointmentSchema);








