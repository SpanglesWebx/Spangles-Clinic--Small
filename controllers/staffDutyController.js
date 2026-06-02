import StaffDutyDay from "../models/StaffDutyDay.js";
import StaffAttendance from "../models/StaffAttendance.js";
import Staff from "../models/Staff.js";

// @desc    Get full staff duty store
// @route   GET /api/staff-duty
// @access  Public
export const getStaffDutyStore = async (req, res) => {
  try {
    const days = await StaffDutyDay.find({});
    const store = {};

    days.forEach((d) => {
      if (d.date === "unitStructure") {
        store["unitStructure"] = d.unitStructureConfig || {};
        return;
      }

      const absentReplacementsObj = {};
      if (d.absentReplacements && d.absentReplacements.size > 0) {
        for (const [key, value] of d.absentReplacements.entries()) {
          absentReplacementsObj[key] = value;
        }
      }

      store[d.date] = {
        assignments: d.assignments || [],
        absentIds: d.absentIds || [],
        absentReplacements: absentReplacementsObj,
      };
    });

    res.status(200).json({ success: true, store });
  } catch (error) {
    console.error("Error fetching staff duty store:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

// @desc    Sync (Upsert) staff duty store
// @route   POST /api/staff-duty/sync
// @access  Public
export const syncStaffDutyStore = async (req, res) => {
  try {
    const { store } = req.body;

    if (!store || typeof store !== "object") {
      return res.status(400).json({ success: false, message: "Invalid store data provided." });
    }

    const activeStaff = await Staff.find({});
    const staffMap = new Map(activeStaff.map(s => [s.staffId, s]));

    const attendanceOps = [];

    const bulkOps = Object.keys(store).map((date) => {
      const dayData = store[date];
      
      let updateDoc;
      if (date === "unitStructure") {
        updateDoc = {
          unitStructureConfig: dayData,
          assignments: [],
          absentIds: [],
          absentReplacements: {}
        };
      } else {
        updateDoc = {
          assignments: dayData.assignments || [],
          absentIds: dayData.absentIds || [],
          absentReplacements: dayData.absentReplacements || {},
        };

        const [year, month] = date.split("-").map(Number);
        const absentIds = dayData.absentIds || [];

        // Revert anyone previously marked Absent who is no longer in the absentIds list
        attendanceOps.push({
          updateMany: {
            filter: { date, status: "Absent", staffId: { $nin: absentIds } },
            update: { $set: { status: "Present" } }
          }
        });

        // Sync Absent to StaffAttendance
        absentIds.forEach((staffId) => {
          const staff = staffMap.get(staffId) || {};
          attendanceOps.push({
            updateOne: {
              filter: { staffId, date },
              update: {
                $set: {
                  staffId,
                  staffName: staff.name || staff.staffName || "",
                  department: staff.department || "",
                  designation: staff.designation || "",
                  date,
                  month,
                  year,
                  status: "Absent",
                }
              },
              upsert: true,
            },
          });
        });
      }

      return {
        updateOne: {
          filter: { date },
          update: { $set: updateDoc },
          upsert: true,
        },
      };
    });

    if (bulkOps.length > 0) {
      await StaffDutyDay.bulkWrite(bulkOps);
    }

    if (attendanceOps.length > 0) {
      await StaffAttendance.bulkWrite(attendanceOps);
    }

    res.status(200).json({ success: true, message: "Store synchronized successfully." });
  } catch (error) {
    console.error("Error syncing staff duty store:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

