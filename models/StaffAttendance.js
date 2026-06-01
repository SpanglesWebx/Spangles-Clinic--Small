import mongoose from "mongoose";

const staffAttendanceSchema = new mongoose.Schema(
  {
    staffId: { type: String, required: true },
    staffName: { type: String },
    department: { type: String },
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

// Unique attendance per staff per day
staffAttendanceSchema.index({ staffId: 1, date: 1 }, { unique: true });

export default mongoose.model("StaffAttendance", staffAttendanceSchema);
