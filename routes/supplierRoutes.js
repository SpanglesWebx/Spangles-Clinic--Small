import express from "express";
import {
  createSupplier,
  listSuppliers,
  getSupplierById,
  updateSupplier,
  getNextSupplierCode,
} from "../controllers/supplierController.js";

const router = express.Router();

router.get("/next-code", getNextSupplierCode);
router.post("/", createSupplier);
router.get("/", listSuppliers);
router.get("/:id", getSupplierById);
router.put("/:id", updateSupplier);

export default router;
