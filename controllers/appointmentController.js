// D:\WebX-Clinic-Management-Backend\backend\controllers\appointmentController.js

import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import Counter from "../models/Counter.js";
import Patient from "../models/Patient.js";
import Doctor from "../models/Doctor.js";
import Prescription from "../models/Prescription.js";

const pad4 = (n) => n.toString().padStart(4, "0");

async function getOrInitSeq() {
  let c = await Counter.findOne({ key: "appointment" });
  if (!c) {
    const count = await Appointment.countDocuments();
    c = await Counter.findOneAndUpdate(
      { key: "appointment" },
      { $set: { seq: count } },
      { upsert: true, new: true }
    );
  }
  return c.seq;
}

/**
 * Helper: given YYYY-MM-DD string, return { start, end } UTC Date objects
 * representing that whole day (00:00:00.000Z - 23:59:59.999Z).
 */
function dateRangeForDay(dateStr) {
  // Expect dateStr like '2025-11-21'
  const start = new Date(dateStr + "T00:00:00.000Z");
  const end = new Date(dateStr + "T23:59:59.999Z");
  return { start, end };
}

export const getNextAppointmentId = async (_req, res) => {
  try {
    const current = await getOrInitSeq();
    res.json({ nextId: `AP${pad4(current + 1)}` });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const createAppointment = async (req, res) => {
  try {
    // Ensure sequence exists for appointmentId
    await getOrInitSeq();
    const c = await Counter.findOneAndUpdate(
      { key: "appointment" },
      { $inc: { seq: 1 } },
      { new: true }
    );

    const appointmentId = `AP${pad4(c.seq)}`;

    // Convert appointmentDate to YYYY-MM-DD
    const dateStr =
      typeof req.body.appointmentDate === "string"
        ? req.body.appointmentDate.split("T")[0]
        : new Date(req.body.appointmentDate).toISOString().split("T")[0];

    // Get start/end of date
    const { start, end } = dateRangeForDay(dateStr);

    // ⭐ Prevent double booking same doctor-same patient-same date-same slot
    const existing = await Appointment.findOne({
      "patient.patientId": req.body.patient.patientId,
      "doctor.doctorId": req.body.doctor.doctorId,
      appointmentDate: { $gte: start, $lte: end },
      timeSlot: req.body.timeSlot
    });

    if (existing) {
      return res.status(400).json({
        message: "You have already booked this doctor for the same slot today.",
      });
    }

    const countForDate = await Appointment.countDocuments({
      appointmentDate: { $gte: start, $lte: end },
    });

    const tokenNo = `TK${pad4(countForDate + 1)}`;

    let visitId;
    const sameDayAppt = await Appointment.findOne({
      "patient.patientId": req.body.patient.patientId,
      appointmentDate: { $gte: start, $lte: end },
      visitId: { $exists: true, $ne: null }
    }).sort({ createdAt: -1 });
    
    if (sameDayAppt && sameDayAppt.visitId) {
      visitId = sameDayAppt.visitId;
    } else {
      let vc = await Counter.findOne({ key: "visit" });
      if (!vc) {
        vc = await Counter.create({ key: "visit", seq: 1 });
      } else {
        vc = await Counter.findOneAndUpdate({ key: "visit" }, { $inc: { seq: 1 } }, { new: true });
      }
      visitId = `VID-${pad4(vc.seq)}`;
    }

    // Create appointment with tokenNo and visitId
    const doc = await Appointment.create({
      appointmentId,
      tokenNo,
      visitId,
      ...req.body
    });

    res.status(201).json(doc);

  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const listAppointments = async (req, res) => {
  try {
    const sort = req.query.sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };

    const filter = {};
    if (req.query.patientType) {
      filter["patient.patientType"] = req.query.patientType;
      // Only show patients who have actual clinical records (Diagnosis, Lab, or Prescription)
      filter.$or = [
        { diagnosis: { $exists: true, $not: { $size: 0 } } },
        { labTests: { $exists: true, $not: { $size: 0 } } },
        { prescriptions: { $exists: true, $not: { $size: 0 } } }
      ];
    }

    // If date query provided, filter by that date
    if (req.query.date) {
      try {
        const dateStr = req.query.date; // expected YYYY-MM-DD
        const { start, end } = dateRangeForDay(dateStr);
        filter.appointmentDate = { $gte: start, $lte: end };
        const list = await Appointment.find(filter).sort(sort);
        return res.json(list);
      } catch (e) {
        return res.status(400).json({ message: "Invalid date" });
      }
    }

    const list = await Appointment.find(filter).sort(sort);
    res.json(list);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const getCounts = async (req, res) => {
  // If date query provided, return count for that date
  if (req.query.date) {
    try {
      const dateStr = req.query.date;
      const { start, end } = dateRangeForDay(dateStr);
      const count = await Appointment.countDocuments({
        appointmentDate: { $gte: start, $lte: end },
      });
      return res.json({ count });
    } catch (e) {
      return res.status(400).json({ message: "Invalid date" });
    }
  }

  const count = await Appointment.countDocuments();
  res.json({ count });
};

export const getAppointment = async (req, res) => {
  try {
    const a = await Appointment.findById(req.params.id);
    if (!a) return res.status(404).json({ message: "Not found" });
    res.json(a);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// export const updateAppointment = async (req, res) => {
//   // If appointmentDate changed, we will NOT recompute token here to avoid token collisions.
//   // Token is generated on create and kept as-is. If you want token recalculation on edit,
//   // that logic should be added carefully (not implemented here).
//   const a = await Appointment.findByIdAndUpdate(req.params.id, req.body, { new: true });
//   if (!a) return res.status(404).json({ message: "Not found" });
//   res.json(a);
// };

export const deleteAppointment = async (req, res) => {
  try {
    const a = await Appointment.findByIdAndDelete(req.params.id);
    if (!a) return res.status(404).json({ message: "Not found" });
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};


export const updateAppointment = async (req, res) => {
  try {
    const updateData = { ...req.body };

    const existingA = await Appointment.findById(req.params.id);
    if (!existingA) return res.status(404).json({ message: "Not found" });

    // ⭐ If OP Nurse sends vitals, automatically move to "Yet to Consult"
    if (req.body.vitals) {
      updateData.status = "Yet to Consult";
    }

    // ⭐ If changing to In Patient, assign a unique ipNumber if missing
    if (updateData.patient && updateData.patient.patientType === "In Patient") {
      if (!existingA.ipNumber) {
        let ipCounter = await Counter.findOne({ key: "ipNumber" });
        if (!ipCounter) {
          ipCounter = await Counter.create({ key: "ipNumber", seq: 1001 }); // start from 1001
        } else {
          ipCounter = await Counter.findOneAndUpdate({ key: "ipNumber" }, { $inc: { seq: 1 } }, { new: true });
        }
        updateData.ipNumber = `IP-${ipCounter.seq}`;
      }
    }

    // Clean subdocuments from invalid ObjectIds (like UUIDs) to prevent CastError
    if (updateData.labTests && Array.isArray(updateData.labTests)) {
      updateData.labTests = updateData.labTests.map(item => {
        if (item && item._id && !mongoose.Types.ObjectId.isValid(item._id)) {
          const { _id, ...rest } = item;
          return rest;
        }
        return item;
      });
    }

    if (updateData.diagnosis && Array.isArray(updateData.diagnosis)) {
      updateData.diagnosis = updateData.diagnosis.map(item => {
        if (item && item._id && !mongoose.Types.ObjectId.isValid(item._id)) {
          const { _id, ...rest } = item;
          return rest;
        }
        return item;
      });
    }

    if (updateData.prescriptions && Array.isArray(updateData.prescriptions)) {
      updateData.prescriptions = updateData.prescriptions.map(item => {
        if (item && item._id && !mongoose.Types.ObjectId.isValid(item._id)) {
          const { _id, ...rest } = item;
          return rest;
        }
        return item;
      });
    }

    if (updateData.scans && Array.isArray(updateData.scans)) {
      updateData.scans = updateData.scans.map(item => {
        if (item && item._id && !mongoose.Types.ObjectId.isValid(item._id)) {
          const { _id, ...rest } = item;
          return rest;
        }
        return item;
      });
    }

    const a = await Appointment.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, strict: false }
    );

    if (!a) return res.status(404).json({ message: "Not found" });

    res.json(a);
  } catch (e) {
    console.error("updateAppointment error:", e.message);
    res.status(400).json({ message: e.message });
  }
};






// at top of file ensure mongoose is imported:
// import mongoose from "mongoose";

export const addDiagnosis = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, notes } = req.body;
    if (!type) return res.status(400).json({ message: "type required" });

    const newEntry = {
      _id: new mongoose.Types.ObjectId(),
      type,
      notes,
      createdAt: new Date(),
    };

    // Load the appointment doc, mutate, then save
    const a = await Appointment.findById(id);
    if (!a) return res.status(404).json({ message: "Appointment not found" });

    // Ensure diagnosis is an array
    if (!Array.isArray(a.diagnosis)) a.diagnosis = [];

    // Insert at front
    a.diagnosis.unshift(newEntry);

    // Save
    await a.save();

    // Return the diagnosis array
    return res.json({ diagnosis: a.diagnosis || [] });
  } catch (e) {
    console.error("addDiagnosis error:", e);
    return res.status(400).json({ message: e.message });
  }
};

// DeleteDiagnosis - DELETE /api/appointments/:id/diagnosis/:diagId
export const deleteDiagnosis = async (req, res) => {
  try {
    const { id, diagId } = req.params;
    const a = await Appointment.findByIdAndUpdate(
      id,
      { $pull: { diagnosis: { _id: diagId } } },
      { new: true }
    );
    if (!a) return res.status(404).json({ message: "Appointment not found" });
    return res.json({ diagnosis: a.diagnosis || [] });
  } catch (e) {
    console.error("deleteDiagnosis error:", e);
    return res.status(400).json({ message: e.message });
  }
};


// Add at bottom of file near addDiagnosis / deleteDiagnosis

export const addLabTest = async (req, res) => {
  try {
    const { id } = req.params;
    const { testName, notes } = req.body;
    if (!testName) return res.status(400).json({ message: "testName required" });

    const newEntry = {
      _id: new mongoose.Types.ObjectId(),
      testName,
      notes: notes || "",
      createdAt: new Date(),
    };

    const a = await Appointment.findById(id);
    if (!a) return res.status(404).json({ message: "Appointment not found" });

    if (!Array.isArray(a.labTests)) a.labTests = [];
    // add to front (newest first)
    a.labTests.unshift(newEntry);

    await a.save();

    return res.json({ labTests: a.labTests || [] });
  } catch (e) {
    console.error("addLabTest error:", e);
    return res.status(400).json({ message: e.message });
  }
};

export const deleteLabTest = async (req, res) => {
  try {
    const { id, labId } = req.params;
    const a = await Appointment.findByIdAndUpdate(
      id,
      { $pull: { labTests: { _id: labId } } },
      { new: true }
    );
    if (!a) return res.status(404).json({ message: "Appointment not found" });
    return res.json({ labTests: a.labTests || [] });
  } catch (e) {
    console.error("deleteLabTest error:", e);
    return res.status(400).json({ message: e.message });
  }
};





// Add prescription: POST /api/appointments/:id/prescription
export const addPrescription = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      category,
      medicineName,
      strength,
      duration,
      routine,
      custom = null
    } = req.body;

    if (!medicineName) return res.status(400).json({ message: "medicineName required" });

    const newEntry = {
      _id: new mongoose.Types.ObjectId(),
      category,
      medicineName,
      strength,
      duration,
      routine,
      custom,
      createdAt: new Date()
    };

    const a = await Appointment.findById(id);
    if (!a) return res.status(404).json({ message: "Appointment not found" });

    if (!Array.isArray(a.prescriptions)) a.prescriptions = [];
    a.prescriptions.unshift(newEntry);
    await a.save();

    // Save in separate schema
    try {
      const patientDoc = await Patient.findOne({ patientId: a.patient.patientId });
      const doctorDoc = await Doctor.findOne({ doctorId: a.doctor.doctorId });

      if (patientDoc && doctorDoc) {
        const newPrescription = new Prescription({
          _id: newEntry._id,
          appointmentId: a._id,
          visitId: a.visitId,
          patientId: patientDoc._id,
          doctorId: doctorDoc._id,
          medicineName,
          category,
          duration,
          routine,
          custom,
          status: "Pending",
        });
        await newPrescription.save();
      }
    } catch (err) {
      console.error("Error saving to separate Prescription schema:", err);
    }

    return res.json({ prescriptions: a.prescriptions || [] });
  } catch (e) {
    console.error("addPrescription error:", e);
    return res.status(400).json({ message: e.message });
  }
};

// PUT /api/appointments/:id/prescription/:prescId
export const updatePrescription = async (req, res) => {
  try {
    const { id, prescId } = req.params;
    const {
      category,
      medicineName,
      strength,
      duration,
      routine,
      custom = null
    } = req.body;

    // Basic validation
    if (!medicineName) return res.status(400).json({ message: "medicineName required" });

    const a = await Appointment.findById(id);
    if (!a) return res.status(404).json({ message: "Appointment not found" });

    if (!Array.isArray(a.prescriptions)) a.prescriptions = [];

    // find index
    const idx = a.prescriptions.findIndex(p => String(p._id) === String(prescId));
    if (idx === -1) return res.status(404).json({ message: "Prescription not found" });

    // update fields
    a.prescriptions[idx] = {
      ...a.prescriptions[idx]._doc, // preserve createdAt etc if mongoose doc
      category,
      medicineName,
      strength,
      duration,
      routine,
      custom,
      // keep createdAt as-is, updatedAt will be controlled by Appointment timestamps
    };

    await a.save();

    // Update in separate schema
    try {
      await Prescription.findByIdAndUpdate(prescId, {
        category,
        medicineName,
        duration,
        routine,
        custom
      });
    } catch (err) {
      console.error("Error updating separate Prescription schema:", err);
    }

    return res.json({ prescriptions: a.prescriptions || [] });
  } catch (e) {
    console.error("updatePrescription error:", e);
    return res.status(400).json({ message: e.message });
  }
};


// Delete prescription: DELETE /api/appointments/:id/prescription/:prescId
export const deletePrescription = async (req, res) => {
  try {
    const { id, prescId } = req.params;
    const a = await Appointment.findByIdAndUpdate(
      id,
      { $pull: { prescriptions: { _id: prescId } } },
      { new: true }
    );
    if (!a) return res.status(404).json({ message: "Appointment not found" });

    // Delete from separate schema
    try {
      await Prescription.findByIdAndDelete(prescId);
    } catch (err) {
      console.error("Error deleting from separate Prescription schema:", err);
    }

    return res.json({ prescriptions: a.prescriptions || [] });
  } catch (e) {
    console.error("deletePrescription error:", e);
    return res.status(400).json({ message: e.message });
  }
};




export const addService = async (req, res) => {
  try {
    const { id } = req.params;
    const { serviceName, fee } = req.body;

    if (!serviceName) {
      return res.status(400).json({ message: "Service name required" });
    }

    const a = await Appointment.findById(id);
    if (!a) return res.status(404).json({ message: "Appointment not found" });

    if (!Array.isArray(a.services)) a.services = [];

    a.services.unshift({
      _id: new mongoose.Types.ObjectId(),
      serviceName,
      fee: Number(fee) || 0,
      createdAt: new Date(),
    });

    await a.save();
    res.json({ services: a.services });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};



export const deleteService = async (req, res) => {
  try {
    const { id, serviceId } = req.params;

    const a = await Appointment.findByIdAndUpdate(
      id,
      { $pull: { services: { _id: serviceId } } },
      { new: true }
    );

    if (!a) return res.status(404).json({ message: "Appointment not found" });

    res.json({ services: a.services || [] });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};
