import express from "express";
import {
  createHRMDepartment,
  getHRMDepartments,
  toggleHRMDepartmentStatus,
} from "../controllers/hrmDepartmentController.js";

const router = express.Router();

router.get("/", getHRMDepartments);
router.post("/", createHRMDepartment);
router.put("/:id/toggle", toggleHRMDepartmentStatus);

export default router;
