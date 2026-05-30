import express from "express";
import {
  generatePayroll,
  listPayrolls,
  markPaid,
  updatePayroll,
} from "../controllers/staffPayrollController.js";

const router = express.Router();

router.get("/", listPayrolls);
router.post("/generate", generatePayroll);
router.put("/:id/pay", markPaid);
router.put("/:id", updatePayroll);

export default router;
