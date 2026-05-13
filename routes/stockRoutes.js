import express from "express";
import {
  createStock,
  listStocks,
  listCategories
} from "../controllers/stockController.js";
import { getNextProductCode } from "../controllers/stockController.js";
import { getStockById } from "../controllers/stockController.js";
import { updateStock } from "../controllers/stockController.js";
import { markStockInactive, markStockActive } from "../controllers/stockController.js";


const router = express.Router();

router.get("/next-code", getNextProductCode);
router.post("/", createStock);
router.get("/", listStocks);
router.get("/categories", listCategories);
router.get("/:id", getStockById);
router.put("/:id", updateStock);
router.patch("/:id/inactive", markStockInactive);
router.patch("/:id/active", markStockActive);


export default router;

