import express from "express";
import {
  generatePayroll,
  getPayroll,
  payPayroll,
  updatePayroll,
} from "../controllers/doctorPayrollController.js";

const router = express.Router();

router.post("/generate", generatePayroll);
router.get("/", getPayroll);
router.put("/:id/pay", payPayroll);
router.put("/:id", updatePayroll);

export default router;
