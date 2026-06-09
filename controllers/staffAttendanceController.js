import StaffAttendance from "../models/StaffAttendance.js";
import Staff from "../models/Staff.js";

// Get attendance for a specific date (optionally filtered by department)
export const getAttendanceByDate = async (req, res) => {
  try {
    const { date, department } = req.query;
    if (!date) return res.status(400).json({ message: "date is required" });
    console.log("HIT GET ATTENDANCE", date);

    // Get all active staff
    const staffFilter = { status: "Active" };
    if (department) staffFilter.department = department;
    const allStaff = await Staff.find(staffFilter);

    // Get existing attendance records for this date
    const records = await StaffAttendance.find({ date });
    const recordMap = new Map(records.map((r) => [r.staffId, r]));

    // Merge — return one entry per staff (existing record or default Present)
    const result = allStaff.map((s) => {
      const existing = recordMap.get(s.staffId);
      return existing
        ? existing.toObject()
        : {
            staffId: s.staffId,
            staffName: s.name,
            department: s.department,
            designation: s.designation,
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

// Mark / update attendance for one staff on a date
export const markAttendance = async (req, res) => {
  try {
    const { staffId, date, status, checkIn, checkOut } = req.body;
    if (!staffId || !date || !status) {
      return res.status(400).json({ message: "staffId, date, status are required" });
    }

    const staff = await Staff.findOne({ staffId });
    const [year, month] = date.split("-").map(Number);

    const record = await StaffAttendance.findOneAndUpdate(
      { staffId, date },
      {
        staffId,
        staffName: staff?.name || "",
        department: staff?.department || "",
        designation: staff?.designation || "",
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

// Bulk mark all active staff as Present for today
export const bulkMarkPresent = async (req, res) => {
  try {
    const { date, department } = req.body;
    if (!date) return res.status(400).json({ message: "date is required" });

    const staffFilter = { status: "Active" };
    if (department) staffFilter.department = department;
    const allStaff = await Staff.find(staffFilter);

    const [year, month] = date.split("-").map(Number);

    const ops = allStaff.map((s) => ({
      updateOne: {
        filter: { staffId: s.staffId, date },
        update: {
          $setOnInsert: {
            staffId: s.staffId,
            staffName: s.name,
            department: s.department,
            designation: s.designation || "",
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

    await StaffAttendance.bulkWrite(ops);
    res.json({ success: true, message: `Marked ${allStaff.length} staff as Present` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get monthly summary for a staff member
export const getMonthlyAttendance = async (req, res) => {
  try {
    const { staffId, month, year } = req.query;
    const records = await StaffAttendance.find({
      staffId,
      month: Number(month),
      year: Number(year),
    });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
