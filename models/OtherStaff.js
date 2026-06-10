import mongoose from "mongoose";

const otherStaffSchema = new mongoose.Schema(
  {
    staffId: { type: String, unique: true }, // e.g. OS-0001
    name: { type: String, required: true },
    designation: { type: String, required: true }, // e.g. Medical Officer, Receptionist
    department: { type: String, default: "Other" },
    phone: { type: String, required: true },
    email: { type: String },
    address: { type: String },
    dob: { type: Date },
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    joiningDate: { type: Date },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    roles: { type: [String], default: ["other-staff"] }
  },
  { timestamps: true }
);

// Auto-generate staffId before saving
otherStaffSchema.pre("save", async function (next) {
  if (this.staffId) return next();
  const count = await mongoose.model("OtherStaff").countDocuments();
  this.staffId = `OS-${String(count + 1).padStart(4, "0")}`;
  next();
});

export default mongoose.model("OtherStaff", otherStaffSchema);
