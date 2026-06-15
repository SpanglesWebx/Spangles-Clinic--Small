import mongoose from "mongoose";
import StaffPayroll from "./models/StaffPayroll.js";
import StaffAttendance from "./models/StaffAttendance.js";
import dotenv from "dotenv";

dotenv.config();

mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/clinic").then(async () => {
  const payrolls = await StaffPayroll.find({ month: 6, year: 2026 });
  console.log("Payrolls:", payrolls.map(p => ({
    staffId: p.staffId,
    workingDays: p.workingDays,
    presentDays: p.presentDays,
    absentDays: p.absentDays
  })));
  
  const att = await StaffAttendance.find({ month: 6, year: 2026, staffId: 'STF-0008' });
  console.log("Attendance STF-0008:", att.length);
  
  process.exit(0);
});
