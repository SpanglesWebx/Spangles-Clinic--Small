import IPRecord from "../models/IPRecord.js";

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
    const { patientId, summary, medications, totalCost } = req.body;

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
            totalCost: Number(totalCost) || 0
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

    const record = await IPRecord.findOneAndUpdate(
      { ipNumber },
      { 
        $setOnInsert: { patientId, status: 'Admitted' },
        $push: { prescriptions: { medicineName, dosage, routine, duration, status: 'Pending' } }
      },
      { new: true, upsert: true }
    );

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
    const { patientId, testName } = req.body;

    const record = await IPRecord.findOneAndUpdate(
      { ipNumber },
      { 
        $setOnInsert: { patientId, status: 'Admitted' },
        $push: { labRequests: { testName, status: 'Pending' } }
      },
      { new: true, upsert: true }
    );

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
