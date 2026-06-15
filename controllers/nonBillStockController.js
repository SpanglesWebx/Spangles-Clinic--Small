// D:\WebX-Clinic-Management-Backend\backend\controllers\nonBillStockController.js
import { NonBillStock } from "../models/Stock.js";
import Counter from "../models/Counter.js";

async function getOrInitSeq() {
  let c = await Counter.findOne({ id: "nonBillStock" });
  if (!c) {
    c = await Counter.create({ id: "nonBillStock", seq: 0 });
  }
  return c.seq;
}

function pad4(num) {
  return String(num).padStart(4, "0");
}

// CREATE or ADD BATCH
export const createNonBillStock = async (req, res) => {
  try {
    let productCode = req.body.productCode;

    // 1. Determine product code
    if (!productCode) {
      await getOrInitSeq();
      const c = await Counter.findOneAndUpdate(
        { id: "nonBillStock" },
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );
      productCode = `N-PRD${pad4(c.seq)}`;
    }

    // 2. Prepare batch data
    const batchData = {
      batchNumber:   req.body.batchNumber,
      expiryDate:    req.body.expiryDate,
      stockedDate:   req.body.stockedDate,
      purchasePrice: req.body.purchasePrice,
      salesPrice:    req.body.salesPrice,
      mrp:           req.body.mrp,
      gstPercent:    req.body.gstPercent,
      quantity:      req.body.quantity,
      stripCount:    req.body.stripCount,
      status:        req.body.status || "Active"
    };

    // 3. Find existing product or create new
    let stock = await NonBillStock.findOne({ productCode });

    if (stock) {
      // Check if batch already exists
      const existingBatchIndex = (stock.batches || []).findIndex(
        (b) => b.batchNumber === batchData.batchNumber
      );

      if (existingBatchIndex >= 0) {
        // Merge/Update existing batch
        stock.batches[existingBatchIndex].quantity = 
          Number(stock.batches[existingBatchIndex].quantity || 0) + Number(batchData.quantity || 0);
        
        stock.batches[existingBatchIndex].expiryDate = batchData.expiryDate;
        stock.batches[existingBatchIndex].purchasePrice = batchData.purchasePrice;
        stock.batches[existingBatchIndex].salesPrice = batchData.salesPrice;
        stock.batches[existingBatchIndex].mrp = batchData.mrp;
        stock.batches[existingBatchIndex].gstPercent = batchData.gstPercent;
        stock.batches[existingBatchIndex].stripCount = 
          Number(stock.batches[existingBatchIndex].stripCount || 0) + Number(batchData.stripCount || 0);
        stock.batches[existingBatchIndex].status = batchData.status;

        // CRITICAL: Tell Mongoose that the batches array has been modified
        stock.markModified('batches');
      } else {
        // Add new batch to existing product
        stock.batches.push(batchData);
      }

      // Update top-level product info if provided
      if (req.body.productName) stock.productName = req.body.productName;
      if (req.body.genericName) stock.genericName = req.body.genericName;
      if (req.body.hsnCode)     stock.hsnCode     = req.body.hsnCode;
      if (req.body.category)    stock.category    = req.body.category;
      if (req.body.unit)        stock.unit        = req.body.unit;
      if (req.body.lowStock)    stock.lowStock    = req.body.lowStock;
      if (req.body.unitsPerStrip) stock.unitsPerStrip = req.body.unitsPerStrip;
      
      await stock.save();
    } else {
      // Create new product with first batch
      stock = await NonBillStock.create({
        ...req.body,
        productCode,
        batches: [batchData]
      });
    }

    res.status(201).json(stock);
  } catch (e) {
    console.error("DEBUG: createNonBillStock error:", e);
    res.status(400).json({ message: e.message });
  }
};

// GET NEXT CODE (for frontend preview)
export const getNextNonBillCode = async (_req, res) => {
  const current = await getOrInitSeq();
  res.json({ nextCode: `N-PRD${pad4(current + 1)}` });
};

// GET ALL NON-BILL STOCKS
export const getNonBillStocks = async (req, res) => {
  try {
    const filter = {};
    if (req.query.productCode) {
      filter.productCode = req.query.productCode;
    }
    if (req.query.date) {
      const startOfDay = new Date(req.query.date);
      const endOfDay = new Date(req.query.date);
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter.$or = [
        { createdAt: { $gte: startOfDay, $lte: endOfDay } },
        { updatedAt: { $gte: startOfDay, $lte: endOfDay } },
        { "batches.stockedDate": { $gte: startOfDay, $lte: endOfDay } }
      ];
    }

    const stocks = await NonBillStock
      .find(filter)
      .sort({ updatedAt: -1 }); // Latest update at top

    res.json(stocks);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const getNonBillStockById = async (req, res) => {
  try {
    const stock = await NonBillStock.findById(req.params.id);
    if (!stock) return res.status(404).json({ message: "Not found" });
    res.json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};


export const markNonBillStockInactive = async (req, res) => {
  try {
    const stock = await NonBillStock.findByIdAndUpdate(
      req.params.id,
      { status: "Inactive" },
      { new: true }
    );

    if (!stock) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const updateNonBillStock = async (req, res) => {
  try {
    const stock = await NonBillStock.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!stock) return res.status(404).json({ message: "Not found" });
    res.json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};
