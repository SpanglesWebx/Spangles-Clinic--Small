import Doctor from "../models/Doctor.js";
import Counter from "../models/Counter.js";
import { isEmailUnique } from "../utils/emailValidation.js";

const pad4 = (n) => n.toString().padStart(4, "0");

async function getOrInitSeq() {
  let c = await Counter.findOne({ key: "doctor" });
  if (!c) {
    const count = await Doctor.countDocuments();
    c = await Counter.findOneAndUpdate(
      { key: "doctor" }, { $set: { seq: count } }, { upsert: true, new: true }
    );
  }
  return c.seq;
}

export const getNextDoctorId = async (_req, res) => {
  try {
    const current = await getOrInitSeq();
    res.json({ nextId: `DR${pad4(current + 1)}` });
  } catch (e) { res.status(500).json({ message: e.message }); }
};

const calcAge = (dob) => {
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
};

// Helpers to parse JSON fields sent within multipart/form-data
function parseMaybeJSON(val, fallback) {
  if (val == null) return fallback;
  try { return typeof val === "string" ? JSON.parse(val) : val; }
  catch { return fallback; }
}

export const createDoctor = async (req, res) => {
  try {
    await getOrInitSeq();
    const c = await Counter.findOneAndUpdate(
      { key: "doctor" }, { $inc: { seq: 1 } }, { new: true }
    );
    const doctorId = `DR${pad4(c.seq)}`;

    const body = req.body;
    
    if (body.email) {
      const unique = await isEmailUnique(body.email);
      if (!unique) {
        return res.status(400).json({ message: "This email address is already registered. Please use a different email address." });
      }
    }
    const doc = {
      doctorId,
      doctorName: body.doctorName,
      dob: new Date(body.dob),
      age: calcAge(body.dob),
      gender: body.gender,
      maritalStatus: body.maritalStatus,
      registrationNo: body.registrationNo,
      department: body.department,
      designation: body.designation,
      specialist: body.specialist,
      mobile: body.mobile,
      email: body.email,
      address: body.address,
      username: body.username,
      password: body.password,
      doctorType: body.doctorType || "Normal",
      salary: body.salary,
      consultationFee: body.consultationCharge,
      surgeryFeePerCase: body.surgeryFeePerCase,
      anesthesiaFeePerCase: body.anesthesiaFeePerCase,
      workingTimings: parseMaybeJSON(body.workingTimings, []),
      education: parseMaybeJSON(body.education, []),
      experience: parseMaybeJSON(body.experience, []),
      totalExperience: body.totalExperience,
      status: body.status || "Active",
      discretion: body.discretion || "",
    };

if (req.file) {
  doc.profileImage = `uploads/DoctorImages/${req.file.filename}`;
}


    const created = await Doctor.create(doc);
    res.status(201).json(created);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const listDoctors = async (req, res) => {
  const sort = req.query.sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
  const docs = await Doctor.find().sort(sort)
    .select("-profileImage.data"); // exclude heavy binary on list
  res.json(docs);
};

export const getCounts = async (_req, res) => {
  const count = await Doctor.countDocuments();
  res.json({ count });
};

export const getDoctor = async (req, res) => {
  console.log("------------------------1", req.params.id)
  const d = await Doctor.findById(req.params.id);
  if (!d) return res.status(404).json({ message: "Not found" });
  res.json(d);
};

export const updateDoctor = async (req, res) => {
  try {
    const body = req.body;

    if (body.email) {
      const unique = await isEmailUnique(body.email, req.params.id);
      if (!unique) {
        return res.status(400).json({ message: "This email address is already registered. Please use a different email address." });
      }
    }
    const updates = {
      doctorName: body.doctorName,
      dob: body.dob ? new Date(body.dob) : undefined,
      gender: body.gender,
      maritalStatus: body.maritalStatus,
      registrationNo: body.registrationNo,
      department: body.department,
      designation: body.designation,
      specialist: body.specialist,
      mobile: body.mobile,
      email: body.email,
      address: body.address,
      username: body.username,
      password: body.password,
      doctorType: body.doctorType,
      salary: body.salary,
      consultationFee: body.consultationCharge,
      surgeryFeePerCase: body.surgeryFeePerCase,
      anesthesiaFeePerCase: body.anesthesiaFeePerCase,
      workingTimings: parseMaybeJSON(body.workingTimings, undefined),
      education: parseMaybeJSON(body.education, undefined),
      experience: parseMaybeJSON(body.experience, undefined),
      totalExperience: body.totalExperience,
      status: body.status,
      discretion: body.discretion || "",
    };

    if (updates.dob) updates.age = calcAge(updates.dob);

if (req.file) {
  updates.profileImage = `uploads/DoctorImages/${req.file.filename}`;
} else if (body.removeImage === "true") {
      updates.profileImage = undefined;
      // use $unset to remove
      const d = await Doctor.findByIdAndUpdate(
        req.params.id, { $unset: { profileImage: 1 } }, { new: true }
      );
      return res.json(d);
    }

    // cleanup undefined fields
    Object.keys(updates).forEach(k => updates[k] === undefined && delete updates[k]);

    const d = await Doctor.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!d) return res.status(404).json({ message: "Not found" });
    res.json(d);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const deleteDoctor = async (req, res) => {
  const d = await Doctor.findByIdAndDelete(req.params.id);
  if (!d) return res.status(404).json({ message: "Not found" });
  res.json({ ok: true });
};

// Serve the image from MongoDB
export const photo = async (req, res) => {
  const d = await Doctor.findById(req.params.id).select("profileImage");
  if (!d || !d.profileImage || !d.profileImage.data) return res.status(404).end();
  res.set("Content-Type", d.profileImage.contentType || "image/jpeg");
  res.send(d.profileImage.data);
};
























// import Doctor from "../models/Doctor.js";
// import Counter from "../models/Counter.js";

// const pad4 = (n) => n.toString().padStart(4, "0");

// async function getOrInitSeq() {
//   let c = await Counter.findOne({ key: "doctor" });
//   if (!c) {
//     const count = await Doctor.countDocuments();
//     c = await Counter.findOneAndUpdate(
//       { key: "doctor" },
//       { $set: { seq: count } },
//       { upsert: true, new: true }
//     );
//   }
//   return c.seq;
// }

// export const getNextDoctorId = async (_req, res) => {
//   const seq = (await getOrInitSeq()) + 1;
//   res.json({ nextId: `DR${pad4(seq)}` });
// };

// export const uploadImage = async (req, res) => {
//   try {
//     const file = req.file;
//     if (!file) return res.status(400).json({ message: "No file uploaded" });
//     res.json({
//       data: file.buffer.toString("base64"),
//       contentType: file.mimetype,
//     });
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// };

// export const createDoctor = async (req, res) => {
//   try {
//     await getOrInitSeq();
//     const c = await Counter.findOneAndUpdate(
//       { key: "doctor" },
//       { $inc: { seq: 1 } },
//       { new: true }
//     );
//     const doctorId = `DR${pad4(c.seq)}`;

//     const data = req.body;
//     const dob = new Date(data.dob);
//     const today = new Date();
//     let age = today.getFullYear() - dob.getFullYear();
//     const m = today.getMonth() - dob.getMonth();
//     if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;

//     const doc = new Doctor({
//       ...data,
//       doctorId,
//       dob,
//       age,
//       profileImage: data.profileImage
//         ? {
//             data: Buffer.from(data.profileImage.data, "base64"),
//             contentType: data.profileImage.contentType,
//           }
//         : null,
//     });

//     await doc.save();
//     res.status(201).json(doc);
//   } catch (e) {
//     res.status(400).json({ message: e.message });
//   }
// };

// export const listDoctors = async (req, res) => {
//   const sort = req.query.sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
//   const docs = await Doctor.find();
//   res.json(docs);
// };

// export const getDoctor = async (req, res) => {
//   const doc = await Doctor.findById(req.params.id);
//   if (!doc) return res.status(404).json({ message: "Doctor not found" });
//   res.json(doc);
// };

// export const updateDoctor = async (req, res) => {
//   try {
//     const data = req.body;
//     if (data.profileImage) {
//       data.profileImage = {
//         data: Buffer.from(data.profileImage.data, "base64"),
//         contentType: data.profileImage.contentType,
//       };
//     }
//     const updated = await Doctor.findByIdAndUpdate(req.params.id, data, { new: true });
//     res.json(updated);
//   } catch (err) {
//     res.status(400).json({ message: err.message });
//   }
// };

// export const deleteDoctor = async (req, res) => {
//   const d = await Doctor.findByIdAndDelete(req.params.id);
//   if (!d) return res.status(404).json({ message: "Not found" });
//   res.json({ ok: true });
// };
