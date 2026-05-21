import express from "express";
import {
  createScanCatalog,
  getScanCatalogs,
  updateScanCatalog,
  deleteScanCatalog,
  createScanBill,
  getScanBills,
  updateScanBill,
  deleteScanBill
} from "../controllers/scanController.js";

const router = express.Router();

// Scan Catalog Routes
router.post("/catalog", createScanCatalog);
router.get("/catalog", getScanCatalogs);
router.put("/catalog/:id", updateScanCatalog);
router.delete("/catalog/:id", deleteScanCatalog);

// Scan Bill Routes
router.post("/bills", createScanBill);
router.get("/bills", getScanBills);
router.put("/bills/:id", updateScanBill);
router.delete("/bills/:id", deleteScanBill);

export default router;
