import mongoose from "mongoose";

const imageSchema = new mongoose.Schema({
  data: Buffer,
  contentType: String,
}, { _id: false });

const educationSchema = new mongoose.Schema({
  institute: String,
  qualification: String,
  year: Number,             // single year (e.g., 2018)
}, { _id: false });

const experienceSchema = new mongoose.Schema({
  hospital: { type: String, required: true },
  years: { type: String },          // example: "3 years 1 month"
  fromYear: { type: Date },         // example: "2017-01-02"
  toYear: { type: Date },           // example: "2020-02-20"
}, { _id: false });

const slotSchema = new mongoose.Schema({
  from: String,
  to: String,
}, { _id: false });

const timingSchema = new mongoose.Schema({
  day: String,
  status: { type: String, enum: ["Working", "Off", "Holiday"], default: "Working" },
  slots: [slotSchema], // 👈 now supports multiple time ranges per day
}, { _id: false });

const doctorSchema = new mongoose.Schema({
  doctorId: { type: String, unique: true },          // "DR0001"
  doctorName: { type: String, required: true },
  dob: { type: Date, required: true },
  age: { type: Number, required: true },
  gender: { type: String, enum: ["Male", "Female"], required: true },
  maritalStatus: { type: String, enum: ["Married", "Unmarried"], required: true },
  registrationNo: { type: String, required: true },
  // department: {
  //   type: String,
  //   enum: ["Dentistry","Pediatrics","Cardiology","Orthopedics","Dermatology","Neurology"],
  //   required: true,
  // },
  department: { type: String, required: true },
  designation: { type: String, required: true },
  // specialist: {
  //   type: String,
  //   enum: ["Dentistry","Pediatrics","Cardiology","Orthopedics","Dermatology","Neurology"],
  //   required: true,
  // },

  // Contact
  mobile: { type: String, required: true },
  email: { type: String, required: true },
  address: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  roles: { type: [String], default: ["doctor"] },

  // Image in MongoDB
  profileImage: { type: String },

  // Payout / Salary
  doctorType: { type: String, enum: ["Normal", "Surgeon", "Anesthetist"], default: "Normal" },
  salary: { type: Number },
  consultationFee: { type: Number },
  surgeryFeePerCase: { type: Number },
  anesthesiaFeePerCase: { type: Number },

  // Structured info
  workingTimings: [timingSchema],
  education: [educationSchema],
  experience: [experienceSchema],
  totalExperience: { type: String },
  discretion: { type: String, default: "" },

  status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
}, { timestamps: true });

export default mongoose.model("Doctor", doctorSchema);




















// import mongoose from "mongoose";

// const workingSchema = new mongoose.Schema({
//   day: { type: String, required: true },
//   from: { type: String },
//   to: { type: String },
//   status: { type: String, enum: ["Working", "Off", "Holiday"], default: "Working" },
// });

// const educationSchema = new mongoose.Schema({
//   institute: { type: String, required: true },
//   qualification: { type: String, required: true },
//   year: { type: Number, required: true },
// });

// const experienceSchema = new mongoose.Schema({
//   hospital: { type: String, required: true },
//   years: { type: Number, required: true },
//   fromYear: { type: Number, required: true },
//   toYear: { type: Number, required: true },
// });

// const imageSchema = new mongoose.Schema({
//   data: Buffer,
//   contentType: String,
// });

// const doctorSchema = new mongoose.Schema(
//   {
//     doctorId: { type: String, unique: true },
//     name: { type: String, required: true },
//     dob: { type: Date, required: true },
//     age: { type: Number, required: true },
//     gender: { type: String, enum: ["Male", "Female"], required: true },
//     registrationNo: { type: String, required: true },
//     department: {
//       type: String,
//       enum: ["Dentistry", "Pediatrics", "Cardiology", "Orthopedics", "Dermatology", "Neurology"],
//       required: true,
//     },
//     specialist: {
//       type: String,
//       enum: ["Dentistry", "Pediatrics", "Cardiology", "Orthopedics", "Dermatology", "Neurology"],
//       required: true,
//     },
//     mobile: { type: String, required: true },
//     email: { type: String, required: true },
//     address: { type: String, required: true },
//     workingTimings: [workingSchema],
//     education: [educationSchema],
//     experience: [experienceSchema],
//     profileImage: imageSchema,
//     status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
//   },
//   { timestamps: true }
// );

// export default mongoose.model("Doctor", doctorSchema);
