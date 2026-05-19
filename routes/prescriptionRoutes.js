import express from "express";
import {
  createPrescriptions,
  getAllPrescriptions,
  updatePrescriptionStatus,
  deletePrescription,
} from "../controllers/prescriptionController.js";

const router = express.Router();

router.post("/", createPrescriptions);
router.get("/", getAllPrescriptions);
router.put("/:id/status", updatePrescriptionStatus);
router.delete("/:id", deletePrescription);

export default router;
