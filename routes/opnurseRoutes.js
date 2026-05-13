// D:\WebX-Clinic-Management-Backend\backend\routes\opnurseRoutes.js
import express from "express";
import {
  getNextAppointmentId,
  createAppointment,
  listAppointments,
  getCounts,
  getAppointment,
  updateAppointment,
  deleteAppointment,
} from "../controllers/appointmentController.js";

const router = express.Router();

// exact same endpoints as appointmentRoutes, but mounted under /api/opnurses
router.get("/next-id", getNextAppointmentId);
router.get("/", listAppointments);
router.get("/count", getCounts);
router.get("/:id", getAppointment);
router.post("/", createAppointment);
router.put("/:id", updateAppointment);
router.delete("/:id", deleteAppointment);

export default router;
