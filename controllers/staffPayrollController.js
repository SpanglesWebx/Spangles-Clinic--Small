import StaffPayroll from "../models/StaffPayroll.js";
import StaffAttendance from "../models/StaffAttendance.js";
import Staff from "../models/Staff.js";

// Generate (or regenerate) payroll for a given month/year
export const generatePayroll = async (req, res) => {
  try {
    const { month, year, department } = req.body;
    if (!month || !year) return res.status(400).json({ message: "month and year required" });

    const staffFilter = { status: "Active" };
    if (department) staffFilter.department = department;
    const allStaff = await Staff.find(staffFilter);

    // Calculate total exact days in the given month/year
    const totalDaysInMonth = new Date(Number(year), Number(month), 0).getDate();
    let WORKING_DAYS = totalDaysInMonth;

    // If generating for the current month, only calculate up to YESTERDAY
    const today = new Date();
    const isCurrentMonth = today.getMonth() + 1 === Number(month) && today.getFullYear() === Number(year);
    
    if (isCurrentMonth) {
      const currentDay = today.getDate();
      WORKING_DAYS = currentDay;
    }

    const results = [];

    for (const s of allStaff) {
      const attendanceRecords = await StaffAttendance.find({
        staffId: s.staffId,
        month: Number(month),
        year: Number(year),
      });

      // Since default is now Present, we count explicit Absent, Half Day, Leave
      const explicitAbsent = attendanceRecords.filter((r) => r.status === "Absent").length;
      const halfDays = attendanceRecords.filter((r) => r.status === "Half Day").length;
      const leaveDays = attendanceRecords.filter((r) => r.status === "Leave").length;
      
      // Absent days is just the explicit absent records
      const absentDays = explicitAbsent;

      // Present days is the rest of the working days up to today
      const actualPresentDays = Math.max(0, WORKING_DAYS - absentDays - halfDays - leaveDays);

      // Leave days are paid, half days are half paid
      const paidDays = actualPresentDays + leaveDays + (halfDays * 0.5);

      const perDay = s.baseSalary / totalDaysInMonth;
      const earnedSalary = paidDays * perDay;
      const deductions = absentDays * perDay;
      const netPay = Math.max(0, earnedSalary); // Net pay is just earned salary, no double deduction

      const updateData = {
        staffId: s.staffId,
        staffName: s.name,
        department: s.department,
        designation: s.designation,
        month: Number(month),
        year: Number(year),
        workingDays: WORKING_DAYS,
        presentDays: actualPresentDays,
        absentDays: absentDays,
        halfDays,
        leaveDays,
        baseSalary: s.baseSalary,
        earnedSalary: Math.round(earnedSalary),
        deductions: Math.round(deductions),
        netPay: Math.round(netPay),
      };

      const payroll = await StaffPayroll.findOneAndUpdate(
        { staffId: s.staffId, month: Number(month), year: Number(year) },
        [
          {
            $set: {
              ...updateData,
              status: { $cond: { if: { $eq: [{ $type: "$status" }, "missing"] }, then: "Pending", else: "$status" } }
            }
          }
        ],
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
