import express from "express";
import {
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  updatePurchaseOrder,
  updatePurchaseOrderStatus,
  getNextPoNumber,
  deletePurchaseOrder
} from "../controllers/purchaseOrderController.js";

const router = express.Router();

router.get("/", getPurchaseOrders);
router.get("/next-code/code", getNextPoNumber); // Placed before /:id to prevent matching issues
router.get("/:id", getPurchaseOrderById);
router.post("/", createPurchaseOrder);
router.put("/:id", updatePurchaseOrder);
router.delete("/:id", deletePurchaseOrder);
router.put("/po/:poNumber/status", updatePurchaseOrderStatus);

export default router;
