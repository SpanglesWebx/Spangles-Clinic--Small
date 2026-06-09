import mongoose from "mongoose";

const doctorAttendanceSchema = new mongoose.Schema(
  {
    doctorId: { type: String, required: true },
    doctorName: { type: String },
    department: { type: String, default: "" },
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

// Unique attendance per doctor per day
doctorAttendanceSchema.index({ doctorId: 1, date: 1 }, { unique: true });

export default mongoose.model("DoctorAttendance", doctorAttendanceSchema);
