import IPRecord from "../models/IPRecord.js";
import mongoose from "mongoose";
import LabRequest from "../models/LabRequest.js";
import { ScanBill, ScanCatalog } from "../models/Scan.js";
import LabCatalog from "../models/LabCatalog.js";
import Patient from "../models/Patient.js";
import Appointment from "../models/Appointment.js";
import Prescription from "../models/Prescription.js";
import Doctor from "../models/Doctor.js";

// Fetch all IP Records
export const getAllIPRecords = async (req, res) => {
  try {
    const records = await IPRecord.find({});
    res.status(200).json(records);
  } catch (error) {
    console.error("Error fetching all IP records:", error);
    res.status(500).json({ message: "Server error fetching all IP records" });
  }
};

// Fetch IP Record for a patient, creating it dynamically if it doesn't exist
export const getIPRecord = async (req, res) => {
  try {
    const { ipNumber } = req.params;
    let record = await IPRecord.findOne({ ipNumber });

    if (!record) {
      // If no record exists, return an empty skeleton. 
      // It will be created upon first vital/round/treatment insertion.
      return res.status(200).json({
        ipNumber,
        vitals: [],
        rounds: [],
        treatments: [],
        status: 'Pending Admission'
      });
    }

    res.status(200).json(record);
  } catch (error) {
    console.error("Error fetching IP record:", error);
    res.status(500).json({ message: "Server error fetching IP record" });
  }
};

// Add Vitals
export const addVitals = async (req, res) => {
  try {
    const { ipNumber } = req.params;
    const { patientId, time, bp, pulse, temp, spo2 } = req.body;

    const record = await IPRecord.findOneAndUpdate(
      { ipNumber },
      { 
        $setOnInsert: { patientId, status: 'Admitted' },
        $push: { vitals: { time, bp, pulse, temp, spo2 } }
      },
      { new: true, upsert: true }
    );

    res.status(201).json({ success: true, record });
  } catch (error) {
    console.error("Error adding vitals:", error);
    res.status(500).json({ message: "Server error adding vitals" });
  }
};

// Add Daily Round
export const addRound = async (req, res) => {
  try {
    const { ipNumber } = req.params;
    const { patientId, time, doctor, notes } = req.body;

    const record = await IPRecord.findOneAndUpdate(
      { ipNumber },
      { 
        $setOnInsert: { patientId, status: 'Admitted' },
        $push: { rounds: { time, doctor, notes } }
      },
      { new: true, upsert: true }
    );

    res.status(201).json({ success: true, record });
  } catch (error) {
    console.error("Error adding round:", error);
    res.status(500).json({ message: "Server error adding round" });
  }
};

// Add Treatment
export const addTreatment = async (req, res) => {
  try {
    const { ipNumber } = req.params;
    const { patientId, time, item, cost } = req.body;

    const record = await IPRecord.findOneAndUpdate(
      { ipNumber },
      { 
        $setOnInsert: { patientId, status: 'Admitted' },
        $push: { treatments: { time, item, cost: Number(cost) || 0 } }
      },
      { new: true, upsert: true }
    );

    res.status(201).json({ success: true, record });
  } catch (error) {
    console.error("Error adding treatment:", error);
    res.status(500).json({ message: "Server error adding treatment" });
  }
};

// Discharge Patient
export const dischargePatient = async (req, res) => {
  try {
    const { ipNumber } = req.params;
    const { patientId, summary, medications, totalCost, discount, paymentMode, bankAccountId } = req.body;

    const record = await IPRecord.findOneAndUpdate(
      { ipNumber },
      { 
        $setOnInsert: { patientId },
        $set: { 
          status: 'Discharged',
          discharge: {
            date: new Date(),
            summary,
            medications,
            totalCost: Number(totalCost) || 0,
            discount: Number(discount) || 0,
            paymentMode: paymentMode || "Cash",
            bankAccountId: bankAccountId || null
          }
        }
      },
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, record });
  } catch (error) {
    console.error("Error discharging patient:", error);
    res.status(500).json({ message: "Server error during discharge" });
  }
};

// Add Prescription
export const addPrescription = async (req, res) => {
  try {
    const { ipNumber } = req.params;
    const { patientId, medicineName, dosage, routine, duration } = req.body;

    const newPrescId = new mongoose.Types.ObjectId();
    const record = await IPRecord.findOneAndUpdate(
      { ipNumber },
      { 
        $setOnInsert: { patientId, status: 'Admitted' },
        $push: { prescriptions: { _id: newPrescId, medicineName, dosage, routine, duration, status: 'Pending' } }
      },
      { new: true, upsert: true }
    );

    // Sync to global Prescription queue for Pharmacy (by pushing to Appointment)
    try {
      const patient = await Patient.findOne({ patientId });
      const appt = await Appointment.findOne({ ipNumber }) || await Appointment.findOne({ "patient.patientId": patientId, "patient.patientType": "In Patient" }).sort({ createdAt: -1 });
      
      if (patient && appt) {
        // Push the same prescription into the Appointment document so the Pharmacy page can see it
        await Appointment.findByIdAndUpdate(appt._id, {
          $push: {
            prescriptions: {
              _id: newPrescId,
              medicineName,
              category: "Tablet",
              duration: { days: duration, timing: routine },
              routine,
              status: "Pending"
            }
          }
        });
      }
    } catch (err) {
      console.error("Error syncing to Appointment model", err);
    }

    res.status(201).json({ success: true, record });
  } catch (error) {
    console.error("Error adding prescription:", error);
    res.status(500).json({ message: "Server error adding prescription" });
  }
};

// Update Prescription Status
export const updatePrescriptionStatus = async (req, res) => {
  try {
    const { ipNumber, prescriptionId } = req.params;
    
    const record = await IPRecord.findOneAndUpdate(
      { ipNumber, "prescriptions._id": prescriptionId },
      { 
        $set: { 
          "prescriptions.$.status": 'Administered',
          "prescriptions.$.administeredAt": new Date()
        } 
      },
      { new: true }
    );

    res.status(200).json({ success: true, record });
  } catch (error) {
    console.error("Error updating prescription status:", error);
    res.status(500).json({ message: "Server error updating prescription status" });
  }
};

// Add Lab Request
export const addLabRequest = async (req, res) => {
  try {
    const { ipNumber } = req.params;
    const { patientId, testName, type } = req.body;

    const newTestId = new mongoose.Types.ObjectId();
    const record = await IPRecord.findOneAndUpdate(
      { ipNumber },
      { 
        $setOnInsert: { patientId, status: 'Admitted' },
        $push: { labRequests: { _id: newTestId, testName, status: 'Pending' } }
      },
      { new: true, upsert: true }
    );

    // Sync to LabRequest or ScanBill collections for Queues and Billing
    try {
      const patient = await Patient.findOne({ patientId });
      const appt = await Appointment.findOne({ ipNumber }) || await Appointment.findOne({ "patient.patientId": patientId, "patient.patientType": "In Patient" }).sort({ createdAt: -1 });

      if (type === "Scan") {
        const scanMatched = await ScanCatalog.findOne({ name: { $regex: new RegExp(testName, "i") } });
        await ScanBill.create({
          id: `SCAN-${Math.floor(1000 + Math.random() * 9000)}`,
          appointmentId: appt ? appt._id : null,
          scanId: newTestId,
          patientId: patientId,
          patientName: patient ? patient.patientName : "Unknown",
          age: patient ? patient.age : "-",
          gender: patient ? patient.gender : "Male",
          doctorName: appt && appt.doctor ? appt.doctor.doctorName : "IP Doctor",
          scanCatalogId: scanMatched ? scanMatched._id : null,
          scanCode: scanMatched ? scanMatched.code : "SCAN-GEN",
          scanName: testName,
          department: scanMatched ? scanMatched.department : "Radiology",
          price: scanMatched ? scanMatched.price : 500,
          status: "Pending Billing",
          importedId: `IPREC-${ipNumber}-${newTestId.toString()}`,
          visitId: appt ? appt.visitId : ""
        });
      } else {
        const labMatched = await LabCatalog.findOne({ name: { $regex: new RegExp(testName, "i") } });
        await LabRequest.create({
          id: `REQ-${Math.floor(1000 + Math.random() * 9000)}`,
          appointmentId: appt ? appt._id : null,
          labTestId: newTestId,
          patientId: patientId,
          patientName: patient ? patient.patientName : "Unknown",
          age: patient ? patient.age : "-",
          gender: patient ? patient.gender : "Male",
          doctorName: appt && appt.doctor ? appt.doctor.doctorName : "IP Doctor",
          testCode: labMatched ? labMatched.code : "LAB-GEN",
          testName: testName,
          price: labMatched ? labMatched.price : 200,
          sample: labMatched ? labMatched.sample : "Blood",
          status: "Pending Billing",
          importedId: `IPREC-${ipNumber}-${newTestId.toString()}`,
          visitId: appt ? appt.visitId : ""
        });
      }
    } catch (err) {
      console.error("Error syncing to Lab/Scan queue", err);
    }

    res.status(201).json({ success: true, record });
  } catch (error) {
    console.error("Error adding lab request:", error);
    res.status(500).json({ message: "Server error adding lab request" });
  }
};

// Update Lab Status (Optional, if doctors manually enter results or if it integrates)
export const updateLabStatus = async (req, res) => {
  try {
    const { ipNumber, labId } = req.params;
    const { results } = req.body;
    
    const record = await IPRecord.findOneAndUpdate(
      { ipNumber, "labRequests._id": labId },
      { 
        $set: { 
          "labRequests.$.status": 'Completed',
          "labRequests.$.results": results
        } 
      },
      { new: true }
    );

    res.status(200).json({ success: true, record });
  } catch (error) {
    console.error("Error updating lab status:", error);
    res.status(500).json({ message: "Server error updating lab status" });
  }
};
