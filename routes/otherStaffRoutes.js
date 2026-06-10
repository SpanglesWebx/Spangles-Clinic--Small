import express from "express";
import {
  getOtherStaff,
  getOtherStaffById,
  createOtherStaff,
  updateOtherStaff,
  deleteOtherStaff,
} from "../controllers/otherStaffController.js";

const router = express.Router();

router.get("/", getOtherStaff);
router.get("/:id", getOtherStaffById);
router.post("/", createOtherStaff);
router.put("/:id", updateOtherStaff);
router.delete("/:id", deleteOtherStaff);

export default router;
