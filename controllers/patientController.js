// D:\WebX-Clinic-Management-Backend\backend\controllers\patientController.js
import mongoose from "mongoose";
import Patient from "../models/Patient.js";
import Appointment from "../models/Appointment.js";
import Counter from "../models/Counter.js";

const pad4 = (n) => n.toString().padStart(4, "0");

// Helper: get current seq; if counter missing, initialize it from Patient.count()
async function getOrInitSeq() {
  let c = await Counter.findOne({ key: "patient" });
  if (!c) {
    const count = await Patient.countDocuments(); // e.g. 4
    c = await Counter.findOneAndUpdate(
      { key: "patient" },
      { $set: { seq: count } }, // seq becomes 4
      { upsert: true, new: true }
    );
  }
  return c.seq; // current sequence number (not yet incremented)
}

export const getNextPatientId = async (_req, res) => {
  try {
    const currentSeq = await getOrInitSeq();  // e.g. 4
    const nextSeq = currentSeq + 1;           // -> 5
    const id = `PT${pad4(nextSeq)}`;          // PT0005
    res.json({ nextId: id });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const createPatient = async (req, res) => {
  try {
    // 1) Ensure counter exists and is in sync at least with count
    await getOrInitSeq();

    // 2) Now increment to reserve the next number
    const c = await Counter.findOneAndUpdate(
      { key: "patient" },
      { $inc: { seq: 1 } },
      { new: true }
    );
    const patientId = `PT${pad4(c.seq)}`;

    const {
      firstName,
      lastName,
      status,
      patientName,
      dob,
      gender,
      bloodGroup,
      maritalStatus,
      mobile,
      email,
      address1,
      address2,
      country,
      state,
      city,
      pincode,
      address,
      patientType,
      doctorId,
      doctorName,
      doctorPhoto,
      department,
      appointmentDate,
      slot,
      discretion,
      reason,
      age: ageFromFrontend, // Extract age if sent
    } = req.body;

    // compute age at save time (keeps list snappy)
    const birth = new Date(dob);
    const today = new Date();
    let calculatedAge = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) calculatedAge--;

    // Use calculated age, or parse frontend age if calculation fails (unlikely)
    const finalAge = calculatedAge >= 0 ? calculatedAge : parseInt(ageFromFrontend) || 0;

    const p = await Patient.create({
      firstName,
      lastName,
      status,
      patientId,
      patientName,
      dob: birth,
      age: finalAge,
      gender,
      bloodGroup,
      maritalStatus,
      mobile,
      email,
      address1,
      address2,
      country,
      state,
      city,
      pincode,
      address,
      patientType,
      doctorId,
      doctorName,
      doctorPhoto,
      department,
      appointmentDate,
      slot,
      reason: reason || [],
      lastVisit: appointmentDate,
      discretion,
    });



    res.status(201).json(p);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const listPatients = async (req, res) => {
  try {
    console.log("Listing patients, sort:", req.query.sort);
    const query = {};
    if (req.query.mobile) {
      query.mobile = req.query.mobile;
    }
    const sort = req.query.sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };
    console.log("DB Call: Patient.find().sort()");
    const patients = await Patient.find(query).sort(sort);
    console.log("DB Call Success, count:", patients.length);
    res.json(patients);
  } catch (error) {
    console.error("Error in listPatients:", error);
    res.status(500).json({ message: error.message });
  }
};

export const getCounts = async (_req, res) => {
  try {
    console.log("Getting patient count");
    console.log("DB Call: Patient.countDocuments()");
    const count = await Patient.countDocuments();
    console.log("DB Call Success, count:", count);
    res.json({ count });
  } catch (error) {
    console.error("Error in getCounts:", error);
    res.status(500).json({ message: error.message });
  }
};

export const getPatient = async (req, res) => {
  try {
    const { id } = req.params;
    let p;

    // Check if ID is a valid MongoDB ObjectId
    if (mongoose.Types.ObjectId.isValid(id)) {
      p = await Patient.findById(id);
    } else {
      // Fallback: search by patientId (e.g., "PT0005")
      p = await Patient.findOne({ patientId: id });
    }

    if (!p) return res.status(404).json({ message: "Not found" });
    res.json(p);
  } catch (error) {
    console.error("Error in getPatient:", error);
    res.status(500).json({ message: error.message });
  }
};

export const updatePatient = async (req, res) => {
  try {
    const { dob, age: ageFromFrontend } = req.body;
    let updateData = { ...req.body };

    if (dob) {
      const birth = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
      updateData.age = age;
      updateData.dob = birth;
    } else if (ageFromFrontend) {
      // If no dob but age provided, ensure it's a number
      updateData.age = parseInt(ageFromFrontend) || 0;
    }

    const p = await Patient.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!p) return res.status(404).json({ message: "Not found" });

    // ⭐ NEW: UPDATE all appointments for this patient
await Appointment.updateMany(
  { "patient.patientId": p.patientId },
  {
    $set: {
      "patient.patientName": p.patientName,
      "patient.mobile": p.mobile,
      "patient.patientType": p.patientType,
      reason: req.body.reason || []
    }
  }
);

    res.json(p);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};


export const deletePatient = async (req, res) => {
  const p = await Patient.findByIdAndDelete(req.params.id);
  if (!p) return res.status(404).json({ message: "Not found" });
  res.json({ ok: true });
};
