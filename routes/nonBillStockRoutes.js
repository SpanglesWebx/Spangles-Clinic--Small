import express from "express";
import {
  createNonBillStock,
  getNextNonBillCode,
  getNonBillStocks,
  getNonBillStockById
} from "../controllers/nonBillStockController.js";
import { markNonBillStockInactive } from "../controllers/nonBillStockController.js";



const router = express.Router();

router.get("/", getNonBillStocks);
router.get("/next-code", getNextNonBillCode);
router.post("/", createNonBillStock);
router.get("/:id", getNonBillStockById);
router.patch("/:id/inactive", markNonBillStockInactive);

export default router;
