import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema({
  id: { type: String, required: true },
  date: { type: String, required: true },
  unitId: { type: String, required: true },
  unitName: { type: String, required: true },
  roleId: { type: String, required: true },
  roleName: { type: String, required: true },
  shift: { type: String, required: true },
  nurseId: { type: String },
  nurseName: { type: String },
  isManual: { type: Boolean, default: false }
}, { _id: false });

const nurseDutyDaySchema = new mongoose.Schema({
  date: { type: String, required: true, unique: true }, // e.g., "2026-05-25"
  assignments: {
    type: [assignmentSchema],
    default: []
  },
  absentIds: {
    type: [String],
    default: []
  },
  absentReplacements: {
    type: Map,
    of: String,
    default: {}
  },
  unitStructureConfig: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, { timestamps: true });

export default mongoose.model("NurseDutyDay", nurseDutyDaySchema);
