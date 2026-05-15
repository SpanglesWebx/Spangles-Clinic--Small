// D:\WebX-Clinic-Management-Backend\backend\routes\appointmentRoutes.js
import express from "express";
import {
  getNextAppointmentId,
  createAppointment,
  listAppointments,
  getCounts,
  getAppointment,
  updateAppointment,
  deleteAppointment, addDiagnosis, deleteDiagnosis, addLabTest,
  deleteLabTest, addPrescription, deletePrescription, updatePrescription,
  addService, deleteService,
} from "../controllers/appointmentController.js";
// import { addDiagnosis, deleteDiagnosis } from "../controllers/appointmentController.js";

const router = express.Router();

router.get("/next-id", getNextAppointmentId);
router.get("/", listAppointments);
router.get("/count", getCounts);
router.get("/:id", getAppointment);
router.post("/", createAppointment);
router.put("/:id", updateAppointment);
router.delete("/:id", deleteAppointment);
router.post("/:id/diagnosis", addDiagnosis);
router.delete("/:id/diagnosis/:diagId", deleteDiagnosis);
router.post("/:id/lab", addLabTest);
router.delete("/:id/lab/:labId", deleteLabTest);
router.post("/:id/prescription", addPrescription);
router.put("/:id/prescription/:prescId", updatePrescription);
router.delete("/:id/prescription/:prescId", deletePrescription);
router.post("/:id/service", addService);
router.delete("/:id/service/:serviceId", deleteService);


export default router;
