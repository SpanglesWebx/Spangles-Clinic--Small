import Nurse, { NurseDepartment, NurseDesignation } from "../models/Nurse.js";
import Counter from "../models/Counter.js";

const pad4 = (n) => n.toString().padStart(4, "0");

async function getOrInitSeq() {
  let c = await Counter.findOne({ key: "nurse" });
  if (!c) {
    const count = await Nurse.countDocuments();
    c = await Counter.findOneAndUpdate(
      { key: "nurse" },
      { $set: { seq: count } },
      { upsert: true, new: true }
    );
  }
  return c.seq;
}

export const getNextNurseId = async (_req, res) => {
  try {
    const current = await getOrInitSeq();
    res.json({ nextId: `NR${pad4(current + 1)}` });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

const calcAge = (dob) => {
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
};

function parseMaybeJSON(val, fallback) {
  if (val == null) return fallback;
  try {
    return typeof val === "string" ? JSON.parse(val) : val;
  } catch {
    return fallback;
  }
}

// ===== CREATE =====
export const createNurse = async (req, res) => {
  try {
    await getOrInitSeq();
    const c = await Counter.findOneAndUpdate(
      { key: "nurse" },
      { $inc: { seq: 1 } },
      { new: true }
    );
    const nurseId = `NR${pad4(c.seq)}`;

    const b = req.body;
    const doc = {
      nurseId,
      nurseName: b.nurseName,
      dob: new Date(b.dob),
      age: calcAge(b.dob),
      gender: b.gender,
      maritalStatus: b.maritalStatus,
      registrationNo: b.registrationNo,
      department: b.department,
      designation: b.designation,
      role: b.role,
      joiningDate: new Date(b.joiningDate),
      staffType: b.staffType,
      jobType: b.jobType,
      mobile: b.mobile,
      email: b.email,
      address: b.address,
      workingTimings: parseMaybeJSON(b.workingTimings, []),
      education: parseMaybeJSON(b.education, []),
      experience: parseMaybeJSON(b.experience, []),
      totalExperience: b.totalExperience,
      status: b.status || "Active",
      username: b.username,
      password: b.password,
    };

    if (req.file) {
      doc.profileImage = `uploads/NurseImages/${req.file.filename}`;
    }

    const created = await Nurse.create(doc);
    res.status(201).json(created);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ===== LIST =====
export const listNurses = async (req, res) => {
  try {
    const sort = req.query.sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
    const rows = await Nurse.find().sort(sort).select("-profileImage.data");
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// ===== COUNT =====
export const getCounts = async (_req, res) => {
  try {
    const count = await Nurse.countDocuments();
    res.json({ count });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// ===== GET ONE =====
export const getNurse = async (req, res) => {
  try {
    const n = await Nurse.findById(req.params.id);
    if (!n) return res.status(404).json({ message: "Not found" });
    res.json(n);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ===== UPDATE =====
export const updateNurse = async (req, res) => {
  try {
    const b = req.body;
    const updates = {
      nurseName: b.nurseName,
      dob: b.dob ? new Date(b.dob) : undefined,
      gender: b.gender,
      maritalStatus: b.maritalStatus,
      registrationNo: b.registrationNo,
      department: b.department,
      designation: b.designation,
      role: b.role,
      joiningDate: b.joiningDate ? new Date(b.joiningDate) : undefined,
      staffType: b.staffType,
      jobType: b.jobType,
      mobile: b.mobile,
      email: b.email,
      address: b.address,
      workingTimings: parseMaybeJSON(b.workingTimings, undefined),
      education: parseMaybeJSON(b.education, undefined),
      experience: parseMaybeJSON(b.experience, undefined),
      totalExperience: b.totalExperience,
      status: b.status,
      username: b.username,
      password: b.password,
    };

    if (updates.dob) updates.age = calcAge(updates.dob);

    if (req.file) {
      updates.profileImage = `uploads/NurseImages/${req.file.filename}`;
    } else if (b.removeImage === "true") {
      await Nurse.findByIdAndUpdate(req.params.id, { $unset: { profileImage: 1 } }, { new: true });
      const fresh = await Nurse.findById(req.params.id);
      return res.json(fresh);
    }

    Object.keys(updates).forEach((k) => updates[k] === undefined && delete updates[k]);
    const n = await Nurse.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!n) return res.status(404).json({ message: "Not found" });
    res.json(n);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ===== DELETE =====
export const deleteNurse = async (req, res) => {
  try {
    const n = await Nurse.findByIdAndDelete(req.params.id);
    if (!n) return res.status(404).json({ message: "Not found" });
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ===== NURSE DEPARTMENT =====
export const getDepartments = async (req, res) => {
  try {
    const depts = await NurseDepartment.find().sort({ createdAt: -1 });
    res.json(depts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createDepartment = async (req, res) => {
  try {
    const { name } = req.body;
    const dept = await NurseDepartment.create({ name });
    res.status(201).json(dept);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const toggleDepartmentStatus = async (req, res) => {
  try {
    const dept = await NurseDepartment.findById(req.params.id);
    if (!dept) return res.status(404).json({ message: "Not found" });

    dept.status = dept.status === "Active" ? "Inactive" : "Active";
    await dept.save();
    res.json(dept);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ===== NURSE DESIGNATION =====
export const getDesignations = async (req, res) => {
  try {
    const desigs = await NurseDesignation.find().sort({ createdAt: -1 });
    res.json(desigs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createDesignation = async (req, res) => {
  try {
    const { name } = req.body;
    const desig = await NurseDesignation.create({ name });
    res.status(201).json(desig);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const toggleDesignationStatus = async (req, res) => {
  try {
    const desig = await NurseDesignation.findById(req.params.id);
    if (!desig) return res.status(404).json({ message: "Not found" });

    desig.status = desig.status === "Active" ? "Inactive" : "Active";
    await desig.save();
    res.json(desig);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
