// D:\WebX-Clinic-Management-Backend\backend\routes\patientRoutes.js
import express from "express";
import {
  getNextPatientId,
  createPatient,
  listPatients,
  getCounts,
  getPatient,
  updatePatient,
  deletePatient,
} from "../controllers/patientController.js";

const router = express.Router();

router.get("/next-id", getNextPatientId);
router.get("/", listPatients);
router.get("/count", getCounts);
router.get("/:id", getPatient);
router.post("/", createPatient);
router.put("/:id", updatePatient);
router.delete("/:id", deletePatient);

export default router;
