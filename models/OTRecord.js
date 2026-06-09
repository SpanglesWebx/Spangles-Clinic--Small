import mongoose from "mongoose";

const otRecordSchema = new mongoose.Schema(
  {
    patientId: { type: String, required: true },
    patientName: { type: String, required: true },
    patientType: { type: String, enum: ["In Patient", "Out Patient"], required: true },
    
    // Reference to original appointment or IP record
    referenceId: { type: String }, 
    
    surgeonId: { type: [String] },
    surgeonName: { type: [String] },
    anesthetistId: { type: [String] },
    anesthetistName: { type: [String] },
    
    surgeryName: { type: String, required: true },
    surgeryDate: { type: Date },
    
    status: {
      type: String,
      enum: ["Requested", "Scheduled", "Pre-Op", "In Surgery", "Recovery", "Completed", "Completed Surgery", "Cancelled"],
      default: "Requested",
    },
    
    isAppointmentNeeded: { type: Boolean, default: false },
    appointmentDate: { type: Date },

    preOpNotes: { type: String, default: "" },
    surgeryNotes: { type: String, default: "" },
    anesthesiaNotes: { type: String, default: "" },
    postOpNotes: { type: String, default: "" },

    shiftedTo: { type: String, default: "" },
    icuBedNumber: { type: String, default: "" },
    roomNumber: { type: String, default: "" },
    roomAllocated: { type: Boolean, default: false },
    
    // Billing related
    usedAnesthesiaDrugs: [{ type: String }],
    anesthesiaDrugFee: { type: Number, default: 0 },
    surgeryFee: { type: Number, default: 0 },
    anesthesiaFee: { type: Number, default: 0 },
    consumablesFee: { type: Number, default: 0 },
    otCharge: { type: Number, default: 0 },
    isBilled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("OTRecord", otRecordSchema);
