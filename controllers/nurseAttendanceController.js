import NurseAttendance from "../models/NurseAttendance.js";
import Nurse from "../models/Nurse.js";

// Get attendance for a specific date (optionally filtered by unit)
export const getAttendanceByDate = async (req, res) => {
  try {
    const { date, unit } = req.query;
    if (!date) return res.status(400).json({ message: "date is required" });

    // Get all active nurses
    const filter = { status: "Active" };
    if (unit) filter.unit = unit;
    const allNurses = await Nurse.find(filter);

    // Get existing attendance records for this date
    const records = await NurseAttendance.find({ date });
    const recordMap = new Map(records.map((r) => [r.nurseId, r]));

    // Merge — return one entry per nurse (existing record or default Present)
    const result = allNurses.map((n) => {
      const existing = recordMap.get(n.nurseId);
      return existing
        ? existing.toObject()
        : {
            nurseId: n.nurseId,
            nurseName: n.nurseName,
            unit: n.unit,
            designation: n.designation,
            date,
            status: "Present",
            checkIn: "",
            checkOut: "",
          };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Mark / update attendance for one nurse on a date
export const markAttendance = async (req, res) => {
  try {
    const { nurseId, date, status, checkIn, checkOut } = req.body;
    if (!nurseId || !date || !status) {
      return res.status(400).json({ message: "nurseId, date, status are required" });
    }

    const nurse = await Nurse.findOne({ nurseId });
    const [year, month] = date.split("-").map(Number);

    const record = await NurseAttendance.findOneAndUpdate(
      { nurseId, date },
      {
        nurseId,
        nurseName: nurse?.nurseName || "",
        unit: nurse?.unit || "",
        designation: nurse?.designation || "",
        date,
        month,
        year,
        status,
        checkIn: checkIn || "",
        checkOut: checkOut || "",
      },
      { upsert: true, new: true }
    );

    res.json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Bulk mark all active nurses as Present for today
export const bulkMarkPresent = async (req, res) => {
  try {
    const { date, unit } = req.body;
    if (!date) return res.status(400).json({ message: "date is required" });

    const filter = { status: "Active" };
    if (unit) filter.unit = unit;
    const allNurses = await Nurse.find(filter);

    const [year, month] = date.split("-").map(Number);

    const ops = allNurses.map((n) => ({
      updateOne: {
        filter: { nurseId: n.nurseId, date },
        update: {
          $setOnInsert: {
            nurseId: n.nurseId,
            nurseName: n.nurseName,
            unit: n.unit,
            designation: n.designation || "",
            date,
            month,
            year,
            status: "Present",
            checkIn: "",
            checkOut: "",
          },
        },
        upsert: true,
      },
    }));

    await NurseAttendance.bulkWrite(ops);
    res.json({ success: true, message: `Marked ${allNurses.length} nurses as Present` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get monthly summary for a nurse
export const getMonthlyAttendance = async (req, res) => {
  try {
    const { nurseId, month, year } = req.query;
    const records = await NurseAttendance.find({
      nurseId,
      month: Number(month),
      year: Number(year),
    });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
