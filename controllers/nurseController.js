import mongoose from "mongoose";
import Nurse, { NurseDesignation } from "../models/Nurse.js";
import { isEmailUnique } from "../utils/emailValidation.js";
import Counter from "../models/Counter.js";
import Role from "../models/Role.js";
const pad4 = (n) => n.toString().padStart(4, "0");

async function findRoleByRef(ref) {
  if (ref == null || ref === "") return null;
  let r = await Role.findOne({ roleId: String(ref) });
  if (!r && mongoose.Types.ObjectId.isValid(ref)) {
    r = await Role.findById(ref);
  }
  if (!r) r = await Role.findOne({ name: String(ref) });
  return r;
}


async function resolveDesignation(b) {
  if (b.designation) return b.designation;
  const ref = b.designationId;
  if (ref == null || ref === "") return undefined;
  let d = null;
  if (mongoose.Types.ObjectId.isValid(ref)) {
    d = await NurseDesignation.findById(ref);
  }
  if (!d) d = await NurseDesignation.findOne({ name: String(ref) });
  return d?.name;
}

function withLegacyFields(nurse) {
  const o = nurse?.toObject ? nurse.toObject() : { ...nurse };
  o.unit = o.unit || o.department;
  o.unitId = o.unitId || o.departmentId;
  o.department = o.department || o.unit;
  o.departmentId = o.departmentId || o.unitId;
  return o;
}


async function resolveNurseFields(b) {
  const unit = b.unit || b.department;
  const unitId = b.unitId || b.departmentId;

  let role = b.role;
  let roleId = b.roleId;
  const roleRef = role || roleId;
  if (roleRef) {
    const r = await findRoleByRef(roleId || role);
    if (r) {
      role = r.name;
      roleId = r.roleId;
    }
  }

  return { unit, unitId, role, roleId };
}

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
    
    if (b.email) {
      const unique = await isEmailUnique(b.email);
      if (!unique) {
        return res.status(400).json({ message: "This email address is already registered. Please use a different email address." });
      }
    }
    
    const { unit, unitId, role, roleId } = await resolveNurseFields(b);
    const designation =
      (await resolveDesignation(b)) || b.designation || role || "Nurse";

    const doc = {
      nurseId,
      nurseName: b.nurseName,
      dob: new Date(b.dob),
      age: calcAge(b.dob),
      gender: b.gender,
      maritalStatus: b.maritalStatus || "Unmarried",
      registrationNo: b.registrationNo || b.medicalLicenseNumber,
      unit,
      unitId,
      designation,
      role,
      roleId,
      joiningDate: b.joiningDate ? new Date(b.joiningDate) : new Date(),
      staffType: b.staffType || "Permanent",
      jobType: b.jobType || "Full Time",
      mobile: b.mobile,
      email: b.email,
      address: b.address || b.address1,
      workingTimings: parseMaybeJSON(b.workingTimings, []),
      education: normalizeEducation(parseMaybeJSON(b.education, [])),
      experience: parseMaybeJSON(b.experience, []),
      totalExperience: b.totalExperience || b.yearOfExperience,
      status: b.status || "Active",
      username: b.username,
      password: b.password,
    };

    if (req.file) {
      doc.profileImage = `uploads/NurseImages/${req.file.filename}`;
    }

    const created = await Nurse.create(doc);
    res.status(201).json(withLegacyFields(created));
  } catch (e) {
    const message =
      e.name === "ValidationError"
        ? Object.values(e.errors)
            .map((err) => err.message)
            .join("; ")
        : e.message;
    res.status(400).json({ message });
  }
};

function normalizeEducation(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map((row) => ({
    institute: row.institute || row.university || row.degree || "",
    qualification: row.qualification || row.degree || "",
    year: row.year || (row.to ? Number(String(row.to).slice(0, 4)) : undefined),
  }));
}

// ===== LIST =====
export const listNurses = async (req, res) => {
  try {
    const sort = req.query.sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
    const rows = await Nurse.find().sort(sort).select("-profileImage.data");


    res.json(rows.map(withLegacyFields));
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
    res.json(withLegacyFields(n));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ===== UPDATE =====
export const updateNurse = async (req, res) => {
  try {
    const b = req.body;
    
    if (b.email) {
      const unique = await isEmailUnique(b.email, req.params.id);
      if (!unique) {
        return res.status(400).json({ message: "This email address is already registered. Please use a different email address." });
      }
    }
    
    const { unit, unitId, role, roleId } = await resolveNurseFields(b);
    const designation = await resolveDesignation(b);

    const updates = {
      nurseName: b.nurseName,
      dob: b.dob ? new Date(b.dob) : undefined,
      gender: b.gender,
      maritalStatus: b.maritalStatus,
      registrationNo: b.registrationNo,
      unit,
      unitId,
      designation: designation ?? b.designation,
      role,
      roleId,
      joiningDate: b.joiningDate ? new Date(b.joiningDate) : undefined,
      staffType: b.staffType,
      jobType: b.jobType,
      mobile: b.mobile,
      email: b.email,
      address: b.address || b.address1,
      workingTimings: parseMaybeJSON(b.workingTimings, undefined),
      education: b.education
        ? normalizeEducation(parseMaybeJSON(b.education, []))
        : undefined,
      experience: parseMaybeJSON(b.experience, undefined),
      totalExperience: b.totalExperience || b.yearOfExperience,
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
      return res.json(withLegacyFields(fresh));
    }

    Object.keys(updates).forEach((k) => updates[k] === undefined && delete updates[k]);
    const n = await Nurse.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!n) return res.status(404).json({ message: "Not found" });
    res.json(withLegacyFields(n));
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
