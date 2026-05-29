import NurseDutyDay from "../models/NurseDutyDay.js";

// @desc    Get full nurse duty store
// @route   GET /api/nurse-duty
// @access  Public (or protected based on your setup)
export const getNurseDutyStore = async (req, res) => {
  try {
    const days = await NurseDutyDay.find({});
    const store = {};

    days.forEach((d) => {
      if (d.date === "unitStructure") {
        store["unitStructure"] = d.unitStructureConfig || {};
        return;
      }

      // Convert absentReplacements Map to plain object if it exists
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
    console.error("Error fetching nurse duty store:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

// @desc    Sync (Upsert) nurse duty store
// @route   POST /api/nurse-duty/sync
// @access  Public
export const syncNurseDutyStore = async (req, res) => {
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
      await NurseDutyDay.bulkWrite(bulkOps);
    }

    res.status(200).json({ success: true, message: "Store synchronized successfully." });
  } catch (error) {
    console.error("Error syncing nurse duty store:", error);
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};
