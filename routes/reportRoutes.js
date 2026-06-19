import express from "express";
import { getProductReport, getSalesReport, getPurchaseReport, getSupplierReport, getLedgerReport } from "../controllers/reportController.js";

const router = express.Router();

// GET /api/reports/product-report
router.get("/product-report", getProductReport);
// GET /api/reports/sales-report
router.get("/sales-report", getSalesReport);

// GET /api/reports/purchase-report
router.get("/purchase-report", getPurchaseReport);

// GET /api/reports/supplier-report
router.get("/supplier-report", getSupplierReport);

// GET /api/reports/ledger-report
router.get("/ledger-report", getLedgerReport);

export default router;
