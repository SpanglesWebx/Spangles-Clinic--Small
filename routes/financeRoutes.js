import express from "express";
import { getFinancialSummary } from "../controllers/financeController.js";

const router = express.Router();

// GET /api/finance/summary
router.get("/summary", getFinancialSummary);

export default router;
