// backend/models/Nurse.js
import mongoose from "mongoose";

const educationSchema = new mongoose.Schema(
  { institute: String, qualification: String, year: Number },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    hospital: { type: String, required: true },
    years: String,
    fromYear: Date,
    toYear: Date,
  },
  { _id: false }
);

const slotSchema = new mongoose.Schema({ from: String, to: String }, { _id: false });

const timingSchema = new mongoose.Schema(
  {
    day: String,
    status: { type: String, enum: ["Working", "Off", "Holiday"], default: "Working" },
    slots: [slotSchema],
  },
  { _id: false }
);

const nurseDepartmentSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" }
}, { timestamps: true });

const nurseDesignationSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" }
}, { timestamps: true });

const nurseSchema = new mongoose.Schema(
  {
    nurseId: { type: String, unique: true },
    nurseName: { type: String, required: true },
    dob: { type: Date, required: true },
    age: { type: Number, required: true },
    gender: { type: String, enum: ["Male", "Female"], required: true },
    maritalStatus: { type: String, enum: ["Married", "Unmarried"], required: true },

    registrationNo: { type: String, required: true },
    designation: {
      type: String,
      required: true,
    },
    department: { type: String, required: true },
    role: { type: String, required: true },
    joiningDate: { type: Date, required: true },
    staffType: { type: String, enum: ["Permanent", "Temporary"], required: true },
    jobType: { type: String, enum: ["Full Time", "Half Time"], required: true },

    // Contact
    mobile: { type: String, required: true },
    email: { type: String, required: true },
    address: { type: String, required: true },

    // 👇 Updated: store as file path string
    profileImage: { type: String },

    workingTimings: [timingSchema],
    education: [educationSchema],
    experience: [experienceSchema],
    totalExperience: String,
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    username: { type: String },
    password: { type: String },
  },
  { timestamps: true }
);

export const NurseDepartment = mongoose.model("NurseDepartment", nurseDepartmentSchema);
export const NurseDesignation = mongoose.model("NurseDesignation", nurseDesignationSchema);
export const Nurse = mongoose.model("Nurse", nurseSchema);

export default Nurse;
