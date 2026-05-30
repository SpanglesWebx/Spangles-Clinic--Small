import express from "express";
import {
  getAttendanceByDate,
  markAttendance,
  bulkMarkPresent,
  getMonthlyAttendance,
} from "../controllers/staffAttendanceController.js";

const router = express.Router();

router.get("/", getAttendanceByDate);
router.get("/monthly", getMonthlyAttendance);
router.post("/mark", markAttendance);
router.post("/bulk-present", bulkMarkPresent);

export default router;
