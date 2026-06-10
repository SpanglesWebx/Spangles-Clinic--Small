import mongoose from "mongoose";

const DEPARTMENTS = ["Housekeeping", "Security", "Maintenance"];

const DESIGNATIONS = {
  Housekeeping: [
    "Housekeeping Supervisor",
    "Housekeeping Staff / Cleaner",
    "Ward Cleaner",
    "Floor Cleaner",
    "Toilet & Washroom Attendant",
    "Waste Management Staff",
    "Biomedical Waste Handler",
    "Laundry Staff",
    "Linen Attendant",
    "Sanitation Worker",
  ],
  Security: ["Security Supervisor", "Security Guard"],
  Maintenance: [
    "Electrician",
    "Plumber",
    "HVAC Technician",
    "General Maintenance Staff",
  ],
};

const staffSchema = new mongoose.Schema(
  {
    staffId: { type: String, unique: true }, // e.g. STF-0001
    name: { type: String, required: true },
    phone: { type: String },
    email: { type: String },
    address: { type: String },
    department: { type: String, required: true },
    designation: { type: String, required: true },
    joiningDate: { type: Date },
    employmentType: {
      type: String,
      enum: ["Full-Time", "Part-Time", "Contract"],
      default: "Full-Time",
    },
    baseSalary: { type: Number, default: 0 },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    username: { type: String, unique: true, sparse: true },
    password: { type: String },
    roles: [{ type: String }],
  },
  { timestamps: true }
);

// Auto-generate staffId before saving
staffSchema.pre("save", async function (next) {
  if (this.staffId) return next();
  const count = await mongoose.model("Staff").countDocuments();
  this.staffId = `STF-${String(count + 1).padStart(4, "0")}`;
  next();
});

export const STAFF_DEPARTMENTS = DEPARTMENTS;
export const STAFF_DESIGNATIONS = DESIGNATIONS;
export default mongoose.model("Staff", staffSchema);
