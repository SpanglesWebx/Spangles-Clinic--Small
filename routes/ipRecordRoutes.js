import express from "express";
import {
  getAllIPRecords,
  getIPRecord,
  addVitals,
  addRound,
  addTreatment,
  dischargePatient,
  addPrescription,
  updatePrescriptionStatus,
  addLabRequest,
  updateLabStatus
} from "../controllers/ipRecordController.js";

const router = express.Router();

router.get("/", getAllIPRecords);
router.get("/:ipNumber", getIPRecord);
router.post("/:ipNumber/vitals", addVitals);
router.post("/:ipNumber/rounds", addRound);
router.post("/:ipNumber/treatments", addTreatment);
router.post("/:ipNumber/discharge", dischargePatient);
router.post("/:ipNumber/prescriptions", addPrescription);
router.put("/:ipNumber/prescriptions/:prescriptionId/status", updatePrescriptionStatus);
router.post("/:ipNumber/labs", addLabRequest);
router.put("/:ipNumber/labs/:labId/status", updateLabStatus);

export default router;
