import express from "express";
import {
  createSaleBill,
  listSaleBills,
  getSaleBill,
  todaySummary,
  updatePaymentStatus
} from "../controllers/saleBillController.js";

const router = express.Router();

router.get("/",             listSaleBills);
router.get("/today-summary", todaySummary);
router.get("/:id",          getSaleBill);
router.post("/",            createSaleBill);
router.put("/:id/pay",      updatePaymentStatus);

export default router;
