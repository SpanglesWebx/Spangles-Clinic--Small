import mongoose from "mongoose";

const roleSchema = new mongoose.Schema(
  {
    roleId: { type: String, unique: true },
    name: { type: String, required: true, unique: true },
    status: { type: String, default: "Active" },
    permissions: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model("Role", roleSchema);
