import express from "express";
import {
  createPurchase,
  listPurchases,
  getPurchaseById,
  updatePurchasePayment,
  getNextPurchaseOrderNo,
} from "../controllers/purchaseController.js";

const router = express.Router();

router.get("/next-code", getNextPurchaseOrderNo);
router.post("/", createPurchase);
router.get("/", listPurchases);
router.get("/:id", getPurchaseById);
router.put("/:id/payment", updatePurchasePayment);

export default router;
