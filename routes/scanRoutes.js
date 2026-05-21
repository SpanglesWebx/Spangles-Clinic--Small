import express from "express";
import {
  createScanCatalog,
  getScanCatalogs,
  updateScanCatalog,
  deleteScanCatalog,
  createScanRequest,
  getScanRequests,
  updateScanRequest,
  deleteScanRequest
} from "../controllers/scanController.js";

const router = express.Router();

// Scan Catalog Routes
router.post("/catalog", createScanCatalog);
router.get("/catalog", getScanCatalogs);
router.put("/catalog/:id", updateScanCatalog);
router.delete("/catalog/:id", deleteScanCatalog);

// Scan Request Routes
router.post("/requests", createScanRequest);
router.get("/requests", getScanRequests);
router.put("/requests/:id", updateScanRequest);
router.delete("/requests/:id", deleteScanRequest);

export default router;
