import mongoose from "mongoose";

const StaffDutyDaySchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      unique: true, // E.g., "2024-03-15" or "unitStructure"
    },
    // For unitStructure tracking
    unitStructureConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    // For regular day tracking
    assignments: {
      type: Array,
      default: [],
    },
    absentIds: {
      type: [String],
      default: [],
    },
    absentReplacements: {
      type: Map,
      of: String,
      default: {},
    },
  },
  { timestamps: true }
);

const StaffDutyDay = mongoose.model("StaffDutyDay", StaffDutyDaySchema);
export default StaffDutyDay;
