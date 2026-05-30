import express from "express";
import {
  getAllStaff,
  getStaffById,
  addStaff,
  updateStaff,
  deleteStaff,
  getDepartmentsConfig,
} from "../controllers/staffController.js";

const router = express.Router();

router.get("/config", getDepartmentsConfig);
router.get("/", getAllStaff);
router.get("/:id", getStaffById);
router.post("/", addStaff);
router.put("/:id", updateStaff);
router.delete("/:id", deleteStaff);

export default router;
