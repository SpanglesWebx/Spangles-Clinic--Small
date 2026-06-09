import mongoose from "mongoose";

const doctorPayrollSchema = new mongoose.Schema(
  {
    doctorId: { type: String, required: true },
    doctorName: { type: String },
    department: { type: String, default: "" },
    designation: { type: String },
    month: { type: Number, required: true }, // 1-12
    year: { type: Number, required: true },
    workingDays: { type: Number, default: 26 }, // standard working days in month
    presentDays: { type: Number, default: 0 },
    absentDays: { type: Number, default: 0 },
    halfDays: { type: Number, default: 0 },
    leaveDays: { type: Number, default: 0 },
    baseSalary: { type: Number, default: 0 },
    earnedSalary: { type: Number, default: 0 },
    deductions: { type: Number, default: 0 },
    bonus: { type: Number, default: 0 },
    netPay: { type: Number, default: 0 },
    status: { type: String, enum: ["Pending", "Paid"], default: "Pending" },
    paidOn: { type: Date, default: null },
    paymentMode: { type: String, default: "Bank Transfer" },
  },
  { timestamps: true }
);

// Unique payroll per doctor per month/year
doctorPayrollSchema.index({ doctorId: 1, month: 1, year: 1 }, { unique: true });

export default mongoose.model("DoctorPayroll", doctorPayrollSchema);
