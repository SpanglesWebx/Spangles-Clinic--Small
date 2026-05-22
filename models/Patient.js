// D:\WebX-Clinic-Management-Backend\backend\models\Patient.js
import mongoose from "mongoose";

const patientSchema = new mongoose.Schema(
  {
    patientId: { type: String, unique: true }, // "PT0001"
    firstName: { type: String },
    lastName: { type: String },
    patientName: { type: String, required: true },

    dob: { type: Date, required: true },
    age: { type: Number, required: true }, // stored for faster listing

    gender: { type: String, enum: ["Male", "Female"], required: true },
    bloodGroup: {
      type: String,
      enum: ["O+", "O-", "A+", "A-", "B+", "B-"],
      required: true,
    },
    maritalStatus: {
      type: String,
      enum: ["Married", "Unmarried"],
      required: true,
    },

    // Contact
    mobile: { type: String, required: true }, // 10 digits
    email: { type: String, required: true },
    address1: { type: String },
    address2: { type: String },
    country: { type: String },
    state: { type: String },
    city: { type: String },
    pincode: { type: String },
    address: { type: String, required: true },


    // Doctor Assignment
    doctorId: { type: String, required: true },
    doctorName: { type: String, required: true },
    doctorPhoto: { type: String }, // ✅ optional, for display in frontend
    department: { type: String, required: true },
    appointmentDate: { type: Date, required: true },
    slot: { type: String },
    // ⭐ ADD THIS
    reason: [{ type: String }],

    // List extras
    lastVisit: { type: Date }, // optional, for list column
    patientType: { type: String, enum: ["In Patient", "Out Patient"], default: "Out Patient" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    discretion: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Patient", patientSchema);
