import express from "express";
import IPAdmission from "../models/IPAdmission.js";
import Room from "../models/Room.js";
import Appointment from "../models/Appointment.js";
import Patient from "../models/Patient.js";
import Receipt from "../models/Receipt.js";

const router = express.Router();

// Get all admissions
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.paymentStatus) {
      filter['billing.paymentStatus'] = req.query.paymentStatus;
    }
    
    const admissions = await IPAdmission.find(filter)
      .populate('patient')
      .populate('room')
      .sort({ admissionDate: -1 });
    res.json(admissions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get pending IP patients from appointments
router.get('/pending', async (req, res) => {
  try {
    // Find all appointments where patient was marked as In Patient
    const appointments = await Appointment.find({ "patient.patientType": "In Patient" });
    
    // Find all currently admitted patients
    const activeAdmissions = await IPAdmission.find({ status: 'Admitted' }).populate('patient');
    const admittedPatientIds = activeAdmissions.map(a => String(a.patient?._id));

    // We want to return unique patient details for the dropdown
    const patientIds = [...new Set(appointments.map(a => a.patient.patientId))];
    
    const pendingPatients = await Patient.find({
      $or: [
        { patientId: { $in: patientIds } },
        { patientType: "In Patient" } // Just in case it's saved in Patient model
      ]
    });

    // Filter out already admitted patients
    const trulyPending = pendingPatients.filter(p => !admittedPatientIds.includes(String(p._id)));

    res.json(trulyPending);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get active admission for a specific room
router.get('/room/:roomId', async (req, res) => {
  try {
    const admission = await IPAdmission.findOne({ room: req.params.roomId, status: 'Admitted' })
      .populate('patient')
      .populate('room');
    if (!admission) return res.status(404).json({ message: 'No active admission found for this room' });
    res.json(admission);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get single admission by ID
router.get('/:id', async (req, res) => {
  try {
    const admission = await IPAdmission.findById(req.params.id)
      .populate('patient')
      .populate('room');
    if (!admission) return res.status(404).json({ message: 'Admission not found' });
    res.json(admission);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admit a patient
router.post('/', async (req, res) => {
  try {
    const admission = new IPAdmission({
      patient: req.body.patient,
      room: req.body.room,
      reason: req.body.reason,
      status: 'Admitted'
    });

    const newAdmission = await admission.save();

    // Update room status to Occupied
    await Room.findByIdAndUpdate(req.body.room, { status: 'Occupied' });

    res.status(201).json(newAdmission);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Discharge patient
router.put('/:id/discharge', async (req, res) => {
  try {
    const admission = await IPAdmission.findById(req.params.id);
    if (!admission) {
      return res.status(404).json({ message: 'Admission not found' });
    }

    admission.status = 'Discharged';
    admission.dischargeDate = new Date();
    
    if (req.body.dischargeSummary) {
      admission.dischargeSummary = req.body.dischargeSummary;
    }
    
    if (req.body.billing) {
      admission.billing = {
        ...admission.billing,
        ...req.body.billing,
        paymentStatus: 'Pending'
      };
    }

    await admission.save();

    // Update room status back to Available
    if (admission.room) {
      await Room.findByIdAndUpdate(admission.room, { status: 'Available' });
    }

    // Change the patient's type back to 'Out Patient' so they don't reappear in pending list
    const patientDoc = await Patient.findById(admission.patient);
    if (patientDoc) {
      patientDoc.patientType = "Out Patient";
      await patientDoc.save();

      // Also update any appointments that were marked as "In Patient"
      await Appointment.updateMany(
        { "patient.patientId": patientDoc.patientId, "patient.patientType": "In Patient" },
        { $set: { "patient.patientType": "Out Patient" } }
      );
    }

    res.json(admission);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Pay IP Bill
router.put('/:id/pay', async (req, res) => {
  try {
    const admission = await IPAdmission.findById(req.params.id).populate('patient');
    if (!admission) {
      return res.status(404).json({ message: 'Admission not found' });
    }

    admission.billing.paymentStatus = 'Paid';
    admission.billing.payId = req.body.payId || `PAY-IP-${Date.now()}`;
    admission.billing.paymentMode = req.body.paymentMode || 'Cash';
    admission.billing.bankAccountId = req.body.bankAccountId || null;
    
    // Auto-generate Receipt
    await Receipt.create({
      date: new Date(),
      category: `IP Admission Bill - ${admission.patient?.patientName || "Walk-in"}`,
      amount: Number(admission.billing.totalAmount || 0),
      paymentMethod: req.body.paymentMode || 'Cash',
      referenceNo: admission.billing.payId,
      description: `Auto-generated from IP Admission Bill`,
      bankAccountId: req.body.bankAccountId || null,
      isAutoGenerated: true
    });

    await admission.save();
    
    res.json(admission);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
