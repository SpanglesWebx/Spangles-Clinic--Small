import mongoose from "mongoose";

const staffPayrollSchema = new mongoose.Schema(
  {
    staffId: { type: String, required: true },
    staffName: { type: String },
    department: { type: String },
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
    paymentMode: { type: String, default: "Cash" },
  },
  { timestamps: true }
);

// Unique payroll per staff per month/year
staffPayrollSchema.index({ staffId: 1, month: 1, year: 1 }, { unique: true });

export default mongoose.model("StaffPayroll", staffPayrollSchema);
