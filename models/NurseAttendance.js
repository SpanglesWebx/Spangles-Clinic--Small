import mongoose from "mongoose";

const nurseAttendanceSchema = new mongoose.Schema(
  {
    nurseId: { type: String, required: true },
    nurseName: { type: String },
    unit: { type: String, default: "" },
    designation: { type: String, default: "" },
    date: { type: String, required: true }, // "YYYY-MM-DD"
    month: { type: Number }, // 1-12
    year: { type: Number },
    status: {
      type: String,
      enum: ["Present", "Absent", "Half Day", "Leave"],
      default: "Absent",
    },
    checkIn: { type: String, default: "" },
    checkOut: { type: String, default: "" },
  },
  { timestamps: true }
);

// Unique attendance per nurse per day
nurseAttendanceSchema.index({ nurseId: 1, date: 1 }, { unique: true });

export default mongoose.model("NurseAttendance", nurseAttendanceSchema);
