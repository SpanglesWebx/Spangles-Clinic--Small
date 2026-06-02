import StaffPayroll from "../models/StaffPayroll.js";
import StaffAttendance from "../models/StaffAttendance.js";
import Staff from "../models/Staff.js";

const WORKING_DAYS = 26;

// Generate (or regenerate) payroll for a given month/year
export const generatePayroll = async (req, res) => {
  try {
    const { month, year, department } = req.body;
    if (!month || !year) return res.status(400).json({ message: "month and year required" });

    const staffFilter = { status: "Active" };
    if (department) staffFilter.department = department;
    const allStaff = await Staff.find(staffFilter);

    const results = [];

    for (const s of allStaff) {
      const attendanceRecords = await StaffAttendance.find({
        staffId: s.staffId,
        month: Number(month),
        year: Number(year),
      });

      const markedAbsent = attendanceRecords.filter((r) => r.status === "Absent").length;
      const halfDays = attendanceRecords.filter((r) => r.status === "Half Day").length;
      const leaveDays = attendanceRecords.filter((r) => r.status === "Leave").length;
      
      const absentDays = markedAbsent;
      const presentDays = WORKING_DAYS - absentDays - halfDays - leaveDays;

      const perDay = s.baseSalary / WORKING_DAYS;
      const earnedSalary = (presentDays + halfDays * 0.5) * perDay;
      const deductions = Math.max(0, absentDays) * perDay;
      const netPay = Math.max(0, earnedSalary - deductions);

      const payroll = await StaffPayroll.findOneAndUpdate(
        { staffId: s.staffId, month: Number(month), year: Number(year) },
        {
          staffId: s.staffId,
          staffName: s.name,
          department: s.department,
          designation: s.designation,
          month: Number(month),
          year: Number(year),
          workingDays: WORKING_DAYS,
          presentDays,
          absentDays: Math.max(0, absentDays),
          halfDays,
          leaveDays,
          baseSalary: s.baseSalary,
          earnedSalary: Math.round(earnedSalary),
          deductions: Math.round(deductions),
          netPay: Math.round(netPay),
          status: "Pending",
        },
        { upsert: true, new: true }
      );

      results.push(payroll);
    }

    res.json({ success: true, count: results.length, payrolls: results });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// List payrolls by month/year
export const listPayrolls = async (req, res) => {
  try {
    const { month, year, department } = req.query;
    const filter = {};
    if (month) filter.month = Number(month);
    if (year) filter.year = Number(year);
    if (department) filter.department = department;
    const payrolls = await StaffPayroll.find(filter).sort({ department: 1, staffName: 1 });
    res.json(payrolls);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Mark a payroll record as paid
export const markPaid = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentMode } = req.body;
    const payroll = await StaffPayroll.findByIdAndUpdate(
      id,
      { status: "Paid", paidOn: new Date(), paymentMode: paymentMode || "Cash" },
      { new: true }
    );
    if (!payroll) return res.status(404).json({ message: "Payroll not found" });
    res.json(payroll);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update bonus or extra deductions for a payroll entry
export const updatePayroll = async (req, res) => {
  try {
    const { id } = req.params;
    const { bonus, deductions, netPay } = req.body;
    const payroll = await StaffPayroll.findByIdAndUpdate(
      id,
      { bonus, deductions, netPay },
      { new: true }
    );
    res.json(payroll);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
