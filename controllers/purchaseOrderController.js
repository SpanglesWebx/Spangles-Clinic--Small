import PurchaseOrder from "../models/PurchaseOrder.js";

// GET /api/purchase-orders
export const getPurchaseOrders = async (req, res) => {
  try {
    let filter = {};
    if (req.query.date) {
      const startOfDay = new Date(req.query.date);
      const endOfDay = new Date(req.query.date);
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter.createdAt = { $gte: startOfDay, $lte: endOfDay };
    }
    const pos = await PurchaseOrder.find(filter).sort({ createdAt: -1 });
    res.json(pos);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch purchase orders", error: error.message });
  }
};

// GET /api/purchase-orders/:id
export const getPurchaseOrderById = async (req, res) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) return res.status(404).json({ message: "Purchase Order not found" });
    res.json(po);
  } catch (error) {
    res.status(500).json({ message: "Error fetching Purchase Order", error: error.message });
  }
};

// GET /api/purchase-orders/next-code/code
export const getNextPoNumber = async (req, res) => {
  try {
    const lastPo = await PurchaseOrder.findOne().sort({ createdAt: -1 });
    if (!lastPo || !lastPo.poNumber) {
      return res.json({ nextCode: "PO-1001" });
    }
    const match = lastPo.poNumber.match(/\d+$/);
    if (match) {
      const nextNum = parseInt(match[0], 10) + 1;
      return res.json({ nextCode: `PO-${nextNum}` });
    }
    res.json({ nextCode: `PO-${Date.now()}` });
  } catch (error) {
    res.status(500).json({ message: "Error generating PO number", error: error.message });
  }
};

// POST /api/purchase-orders
export const createPurchaseOrder = async (req, res) => {
  try {
    const newPO = new PurchaseOrder(req.body);
    const savedPO = await newPO.save();
    res.status(201).json(savedPO);
  } catch (error) {
    res.status(400).json({ message: "Failed to create Purchase Order", error: error.message });
  }
};

// PUT /api/purchase-orders/:id
export const updatePurchaseOrder = async (req, res) => {
  try {
    const updatedPO = await PurchaseOrder.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedPO) return res.status(404).json({ message: "Purchase Order not found" });
    res.json(updatedPO);
  } catch (error) {
    res.status(400).json({ message: "Failed to update Purchase Order", error: error.message });
  }
};

// PUT /api/purchase-orders/po/:poNumber/status
export const updatePurchaseOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const updatedPO = await PurchaseOrder.findOneAndUpdate(
      { poNumber: req.params.poNumber },
      { status },
      { new: true }
    );
    if (!updatedPO) return res.status(404).json({ message: "Purchase Order not found" });
    res.json(updatedPO);
  } catch (error) {
    res.status(400).json({ message: "Failed to update Purchase Order status", error: error.message });
  }
};

// DELETE /api/purchase-orders/:id
export const deletePurchaseOrder = async (req, res) => {
  try {
    const deletedPO = await PurchaseOrder.findByIdAndDelete(req.params.id);
    if (!deletedPO) return res.status(404).json({ message: "Purchase Order not found" });
    res.json({ message: "Purchase Order deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete Purchase Order", error: error.message });
  }
};
