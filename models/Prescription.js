import mongoose from "mongoose";

const PrescriptionSchema = new mongoose.Schema(
  {
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
    },
    visitId: { type: String },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    medicineName: {
      type: String,
      required: true,
    },
    category: {
      type: String, // Tablet, Syrup, Injection
      default: "Tablet",
    },
    duration: {
      days: { type: String },
      timing: { type: String }, // After Meals, etc.
    },
    routine: {
      type: String, // Once Daily, etc.
    },
    custom: {
      morning: { type: String, default: "0" },
      afternoon: { type: String, default: "0" },
      evening: { type: String, default: "0" },
      night: { type: String, default: "0" },
    },
    quantity: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["Pending", "Dispensed", "Cancelled"],
      default: "Pending",
    },
    notes: {
      type: String,
    },
  },
  { timestamps: true }
);

const Prescription = mongoose.model("Prescription", PrescriptionSchema);
export default Prescription;
