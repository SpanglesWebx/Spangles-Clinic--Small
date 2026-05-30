import Prescription from "../models/Prescription.js";
import IPRecord from "../models/IPRecord.js";

// Create multiple prescriptions
export const createPrescriptions = async (req, res) => {
  try {
    const { prescriptions } = req.body;
    if (!Array.isArray(prescriptions) || prescriptions.length === 0) {
      return res.status(400).json({ message: "No prescriptions provided" });
    }

    const saved = await Prescription.insertMany(prescriptions);
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get all prescriptions with details
export const getAllPrescriptions = async (req, res) => {
  try {
    const prescriptions = await Prescription.find()
      .populate("patientId", "patientName patientId")
      .populate("doctorId", "doctorName department")
      .sort({ createdAt: -1 });
    res.json(prescriptions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update prescription status (Dispensed, etc.)
export const updatePrescriptionStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await Prescription.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    // Sync back to IPRecord if it was prescribed from the IP Ward
    if (updated && (status === "Dispensed" || status === "Administered")) {
      await IPRecord.updateOne(
        { "prescriptions._id": updated._id },
        { 
          $set: { 
            "prescriptions.$.status": "Administered",
            "prescriptions.$.administeredAt": new Date()
          } 
        }
      );
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Delete/Cancel prescription
export const deletePrescription = async (req, res) => {
  try {
    await Prescription.findByIdAndDelete(req.params.id);
    res.json({ message: "Prescription deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
