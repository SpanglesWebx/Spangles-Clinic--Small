import express from "express";
import {
  // Stock CRUD
  addGRNStock,
  createStock,
  listStocks,
  getNextProductCode,
  getStockById,
  updateStock,
  markStockInactive,
  markStockActive,
} from "../controllers/stockController.js";

const router = express.Router();

router.post("/add-grn-stock", addGRNStock);
router.get("/next-code", getNextProductCode);
router.post("/", createStock);
router.get("/", listStocks);
router.get("/:id", getStockById);
router.put("/:id", updateStock);
router.patch("/:id/inactive", markStockInactive);
router.patch("/:id/active", markStockActive);

export default router;
