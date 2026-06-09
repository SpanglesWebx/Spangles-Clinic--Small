import NursePayroll from "../models/NursePayroll.js";
import NurseAttendance from "../models/NurseAttendance.js";
import Nurse from "../models/Nurse.js";

// Generate or update payroll for all active nurses for a given month/year
export const generatePayroll = async (req, res) => {
  try {
    const { month, year, workingDays } = req.body;
    if (!month || !year) {
      return res.status(400).json({ message: "month and year required" });
    }

    const m = Number(month);
    const y = Number(year);
    const wDays = Number(workingDays) || 26; // Default to 26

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

    // Get all active nurses
    const allNurses = await Nurse.find({ status: "Active" });

    // For each nurse, calculate attendance
    const results = [];
    for (const n of allNurses) {
      const records = await NurseAttendance.find({ nurseId: n.nurseId, month: m, year: y });

      const explicitAbsent = records.filter((r) => r.status === "Absent").length;
      const halfDays = records.filter((r) => r.status === "Half Day").length;
      const leaveDays = records.filter((r) => r.status === "Leave").length;

      const absentDays = explicitAbsent;
      const actualPresentDays = Math.max(0, WORKING_DAYS - absentDays - halfDays - leaveDays);

      // Leave days are paid, half days are half paid
      const paidDays = actualPresentDays + leaveDays + (halfDays * 0.5);

      // We need a base salary. Assume it's stored on Nurse or passed somehow. 
      // For now, default to a placeholder if not set (could be 15000)
      const baseSalary = 15000; // Hardcoded default, can be fetched if added to Nurse model
      const perDay = baseSalary / totalDaysInMonth;

      const earnedSalary = paidDays * perDay;
      const deductions = absentDays * perDay;
      const netPay = Math.max(0, earnedSalary); // Without bonus

      // Upsert payroll record
      const payrollRecord = await NursePayroll.findOneAndUpdate(
        { nurseId: n.nurseId, month: m, year: y },
        [
          {
            $set: {
              nurseId: n.nurseId,
              nurseName: n.nurseName,
              unit: n.unit,
              designation: n.designation,
              month: m,
              year: y,
              workingDays: WORKING_DAYS,
              presentDays: actualPresentDays,
              absentDays,
              halfDays,
              leaveDays,
              baseSalary: baseSalary,
              earnedSalary: Math.round(earnedSalary),
              deductions: Math.round(deductions),
              netPay: Math.round(netPay),
              status: { $cond: { if: { $eq: [{ $type: "$status" }, "missing"] }, then: "Pending", else: "$status" } }
            }
          }
        ],
        { upsert: true, new: true }
      );
      results.push(payrollRecord);
    }

    res.json({ message: "Payroll generated successfully", count: results.length });
  } catch (err) {
    console.error("Generate payroll error:", err);
    res.status(500).json({ message: err.message });
  }
};

// Get payroll records for a specific month/year
export const getPayroll = async (req, res) => {
  try {
    const { month, year, unit } = req.query;
    if (!month || !year) return res.status(400).json({ message: "month and year required" });

    const filter = { month: Number(month), year: Number(year) };
    if (unit) filter.unit = unit;

    const records = await NursePayroll.find(filter);
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Mark individual payroll as paid
export const payPayroll = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentMode } = req.body;

    const record = await NursePayroll.findByIdAndUpdate(
      id,
      {
        status: "Paid",
        paidOn: new Date(),
        paymentMode: paymentMode || "Bank Transfer",
      },
      { new: true }
    );
    res.json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update individual payroll details (bonus, deductions)
export const updatePayroll = async (req, res) => {
  try {
    const { id } = req.params;
    const { bonus, deductions, baseSalary } = req.body;

    const record = await NursePayroll.findById(id);
    if (!record) return res.status(404).json({ message: "Not found" });

    if (baseSalary !== undefined) record.baseSalary = baseSalary;
    if (bonus !== undefined) record.bonus = bonus;
    if (deductions !== undefined) record.deductions = deductions;

    // Recalculate net pay
    const effectivePresent = record.presentDays + record.leaveDays + (record.halfDays * 0.5);
    let earnedSalary = (record.baseSalary / record.workingDays) * effectivePresent;
    if (effectivePresent >= record.workingDays) earnedSalary = record.baseSalary;

    record.earnedSalary = Math.round(earnedSalary);
    
    // Total net pay = earned - explicit deductions + bonus
    record.netPay = record.earnedSalary - record.deductions + record.bonus;
    
    await record.save();
    res.json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
