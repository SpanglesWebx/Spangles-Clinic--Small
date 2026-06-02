import StaffDutyDay from "../models/StaffDutyDay.js";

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

    res.status(200).json({ success: true, message: "Store synchronized successfully." });
  } catch (error) {
    console.error("Error syncing staff duty store:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};
