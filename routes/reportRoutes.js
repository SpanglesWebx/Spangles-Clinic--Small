import express from "express";
import { getProductReport } from "../controllers/reportController.js";

const router = express.Router();

// GET /api/reports/product-report
router.get("/product-report", getProductReport);

export default router;
