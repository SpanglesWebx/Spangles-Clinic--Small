import express from "express";
import { NonBillStock } from "../models/Stock.js";
import {
  createNonBillStock,
  getNextNonBillCode,
  getNonBillStocks,
  getNonBillStockById,
  updateNonBillStock,
  markNonBillStockInactive
} from "../controllers/nonBillStockController.js";



const router = express.Router();

router.get("/", getNonBillStocks);
router.get("/next-code", getNextNonBillCode);
router.post("/", createNonBillStock);
router.get("/:id", getNonBillStockById);
router.put("/:id", updateNonBillStock);
router.patch("/:id/inactive", markNonBillStockInactive);
router.get("/maintenance/drop-index", async (req, res) => {
  try {
    const col = NonBillStock.collection;
    await col.dropIndex("productCode_1");
    res.json({ message: "Index dropped successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
