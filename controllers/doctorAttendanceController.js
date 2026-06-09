import DoctorAttendance from "../models/DoctorAttendance.js";
import Doctor from "../models/Doctor.js";

// Get attendance for a specific date (optionally filtered by department)
export const getAttendanceByDate = async (req, res) => {
  try {
    const { date, department } = req.query;
    if (!date) return res.status(400).json({ message: "date is required" });

    // Get all active doctors
    const filter = { status: "Active" };
    if (department) filter.department = department;
    const allDoctors = await Doctor.find(filter);

    // Get existing attendance records for this date
    const records = await DoctorAttendance.find({ date });
    const recordMap = new Map(records.map((r) => [r.doctorId, r]));

    // Merge — return one entry per doctor (existing record or default Present)
    const result = allDoctors.map((d) => {
      const existing = recordMap.get(d.doctorId);
      return existing
        ? existing.toObject()
        : {
            doctorId: d.doctorId,
            doctorName: d.doctorName,
            department: d.department,
            designation: d.designation,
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

// Mark / update attendance for one doctor on a date
export const markAttendance = async (req, res) => {
  try {
    const { doctorId, date, status, checkIn, checkOut } = req.body;
    if (!doctorId || !date || !status) {
      return res.status(400).json({ message: "doctorId, date, status are required" });
    }

    const doctor = await Doctor.findOne({ doctorId });
    const [year, month] = date.split("-").map(Number);

    const record = await DoctorAttendance.findOneAndUpdate(
      { doctorId, date },
      {
        doctorId,
        doctorName: doctor?.doctorName || "",
        department: doctor?.department || "",
        designation: doctor?.designation || "",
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

// Bulk mark all active doctors as Present for today
export const bulkMarkPresent = async (req, res) => {
  try {
    const { date, department } = req.body;
    if (!date) return res.status(400).json({ message: "date is required" });

    const filter = { status: "Active" };
    if (department) filter.department = department;
    const allDoctors = await Doctor.find(filter);

    const [year, month] = date.split("-").map(Number);

    const ops = allDoctors.map((d) => ({
      updateOne: {
        filter: { doctorId: d.doctorId, date },
        update: {
          $setOnInsert: {
            doctorId: d.doctorId,
            doctorName: d.doctorName,
            department: d.department,
            designation: d.designation || "",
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

    await DoctorAttendance.bulkWrite(ops);
    res.json({ success: true, message: `Marked ${allDoctors.length} doctors as Present` });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get monthly summary for a doctor
export const getMonthlyAttendance = async (req, res) => {
  try {
    const { doctorId, month, year } = req.query;
    const records = await DoctorAttendance.find({
      doctorId,
      month: Number(month),
      year: Number(year),
    });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
