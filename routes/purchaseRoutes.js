import express from "express";
import {
  createPurchase,
  listPurchases,
  getPurchaseById,
  updatePurchase,
  updatePurchasePayment,
  getNextPurchaseOrderNo,
  updatePurchaseStatusByPONumber,
} from "../controllers/purchaseController.js";

const router = express.Router();

router.get("/next-code", getNextPurchaseOrderNo);
router.post("/", createPurchase);
router.get("/", listPurchases);
router.get("/:id", getPurchaseById);
router.put("/:id", updatePurchase);
router.put("/:id/payment", updatePurchasePayment);
router.put("/po/:poNumber/status", updatePurchaseStatusByPONumber);

export default router;
