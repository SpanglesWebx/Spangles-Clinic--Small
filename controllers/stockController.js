import Stock, { Category, GenericName, HsnCode, Gst, Unit } from "../models/Stock.js";
import Counter from "../models/Counter.js";

const pad4 = (n) => n.toString().padStart(4, "0");

async function getOrInitProductSeq() {
  let c = await Counter.findOne({ key: "product" });
  if (!c) {
    const count = await Stock.countDocuments();
    c = await Counter.findOneAndUpdate(
      { key: "product" },
      { $set: { seq: count } },
      { upsert: true, new: true }
    );
  }
  return c.seq;
}

// ─────────────────────────────────────────────
// BILLABLE STOCK CRUD
// ─────────────────────────────────────────────

export const addGRNStock = async (req, res) => {
  try {
    const { items, receivedDate } = req.body;
    if (!items || !Array.isArray(items)) {
      return res.status(400).json({ message: "Invalid items array" });
    }

    const { NonBillStock } = await import("../models/Stock.js"); 

    for (const item of items) {
      if (!item.productCode) continue;

      const batchNum = item.batchNumber || item.batch || "";
      const expiry = (item.expiryDate || item.expiry) ? new Date(item.expiryDate || item.expiry) : null;
      const purchasePrice = Number(item.purchasePrice || item.cost || item.rate) || 0;
      const gst = Number(item.gstPercent || item.gst) || 0;
      const qtyToAdd = Number(item.totalQty || item.quantity) || 0;

      // Try finding in Billable Stock
      let stock = await Stock.findOne({ productCode: item.productCode });
      let isNonBill = false;

      if (!stock) {
        // If not found, try NonBillable Stock
        stock = await NonBillStock.findOne({ productCode: item.productCode });
        isNonBill = true;
      }

      if (stock) {
        const existingBatchIndex = batchNum ? stock.batches.findIndex(b => b.batchNumber === batchNum) : -1;

        if (existingBatchIndex >= 0) {
          // Update existing batch
          stock.batches[existingBatchIndex].quantity = (stock.batches[existingBatchIndex].quantity || 0) + qtyToAdd;
          stock.batches[existingBatchIndex].purchasePrice = purchasePrice;
          if (expiry) stock.batches[existingBatchIndex].expiryDate = expiry;
          stock.batches[existingBatchIndex].gstPercent = gst;
          if (item.salePrice !== undefined) stock.batches[existingBatchIndex].salesPrice = item.salePrice;
          if (item.tabletRate !== undefined) stock.batches[existingBatchIndex].tabletRate = item.tabletRate;
          if (item.mrp !== undefined) stock.batches[existingBatchIndex].mrp = item.mrp;
        } else {
          // Create new batch
          stock.batches.push({
            batchNumber: batchNum,
            expiryDate: expiry,
            stockedDate: receivedDate ? new Date(receivedDate) : new Date(),
            purchasePrice: purchasePrice,
            salesPrice: item.salePrice !== undefined ? item.salePrice : purchasePrice, // use provided salePrice if available
            tabletRate: item.tabletRate !== undefined ? item.tabletRate : 0,           // use provided tabletRate
            mrp: item.mrp !== undefined ? item.mrp : purchasePrice,                   // use provided mrp
            gstPercent: gst,
            quantity: qtyToAdd,
          });
        }
        await stock.save();
      }
    }

    res.json({ message: "Stock successfully updated from GRN" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const createStock = async (req, res) => {
  try {
    await getOrInitProductSeq();
    const c = await Counter.findOneAndUpdate(
      { key: "product" },
      { $inc: { seq: 1 } },
      { new: true }
    );
    const productCode = `PRD${pad4(c.seq)}`;

    // Prepare batch data
    const batchData = {
      batchNumber:   req.body.batchNumber,
      expiryDate:    req.body.expiryDate,
      stockedDate:   req.body.stockedDate,
      purchasePrice: req.body.purchasePrice,
      salesPrice:    req.body.salesPrice,
      mrp:           req.body.mrp,
      gstPercent:    req.body.gstPercent,
      quantity:      req.body.quantity,
    };

    const stock = await Stock.create({
      productCode,
      productName:      req.body.productName,
      genericName:      req.body.genericName,
      hsnCode:          req.body.hsnCode,
      category:         req.body.category,
      strengthMg:       req.body.strengthMg,
      unit:             req.body.unit,
      lowStock:         req.body.lowStock,
      expiryAlertValue: req.body.expiryAlertValue,
      expiryAlertUnit:  req.body.expiryAlertUnit,
      batches:          [batchData],
    });

    res.status(201).json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};


export const listStocks = async (req, res) => {
  try {
    let filter = {};
    if (req.query.date) {
      const startOfDay = new Date(req.query.date);
      const endOfDay = new Date(req.query.date);
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter = {
        $or: [
          { createdAt: { $gte: startOfDay, $lte: endOfDay } },
          { updatedAt: { $gte: startOfDay, $lte: endOfDay } },
          { "batches.stockedDate": { $gte: startOfDay, $lte: endOfDay } }
        ]
      };
    }
    const stocks = await Stock.find(filter).sort({ createdAt: -1 }).lean();
    
    // 🔹 Dynamically get values from the Purchase DB for each batch
    const { default: Purchase } = await import("../models/Purchase.js");
    
    for (let stock of stocks) {
      if (stock.batches && stock.batches.length > 0) {
        for (let batch of stock.batches) {
          if (!batch.batchNumber) continue;
          
          const purchase = await Purchase.findOne({
            "items.productCode": stock.productCode,
            "items.batchNumber": batch.batchNumber
          }).sort({ createdAt: -1 });

          if (purchase) {
            const item = purchase.items.find(
              i => i.productCode === stock.productCode && i.batchNumber === batch.batchNumber
            );
            
            if (item) {
              if (item.salePrice !== undefined) batch.salesPrice = item.salePrice;
              if (item.tabletRate !== undefined) batch.tabletRate = item.tabletRate;
              if (item.mrp !== undefined) batch.mrp = item.mrp;
              if (item.purchasePrice !== undefined) batch.purchasePrice = item.purchasePrice;
            }
          }
        }
      }
    }
    
    res.json(stocks);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const getNextProductCode = async (_req, res) => {
  try {
    const currentSeq = await getOrInitProductSeq();
    res.json({ nextCode: `PRD${pad4(currentSeq + 1)}` });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const getStockById = async (req, res) => {
  try {
    const stock = await Stock.findById(req.params.id).lean();
    if (!stock) return res.status(404).json({ message: "Not found" });

    // 🔹 Dynamically get values from the Purchase DB for each batch
    // This ensures historical mismatches are bypassed and View Stock shows the 100% correct purchase DB values
    const { default: Purchase } = await import("../models/Purchase.js");
    
    if (stock.batches && stock.batches.length > 0) {
      for (const batch of stock.batches) {
        if (!batch.batchNumber) continue;
        
        // Find the latest purchase item for this product code and batch number
        const purchase = await Purchase.findOne({
          "items.productCode": stock.productCode,
          "items.batchNumber": batch.batchNumber
        }).sort({ createdAt: -1 });

        if (purchase) {
          const item = purchase.items.find(
            i => i.productCode === stock.productCode && i.batchNumber === batch.batchNumber
          );
          
          if (item) {
            if (item.salePrice !== undefined) batch.salesPrice = item.salePrice;
            if (item.tabletRate !== undefined) batch.tabletRate = item.tabletRate;
            if (item.mrp !== undefined) batch.mrp = item.mrp;
            if (item.purchasePrice !== undefined) batch.purchasePrice = item.purchasePrice;
          }
        }
      }
    }

    res.json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const updateStock = async (req, res) => {
  try {
    const data = { ...req.body };
    
    // Check if flat batch fields are provided
    if (data.batchNumber || data.quantity || data.expiryDate) {
      const stock = await Stock.findById(req.params.id);
      if (stock) {
        if (!stock.batches || stock.batches.length === 0) {
          stock.batches = [{}];
        }
        
        // Update the first batch (standard behavior for flat-to-array transition)
        const b = stock.batches[0];
        if (data.batchNumber) b.batchNumber = data.batchNumber;
        if (data.expiryDate)  b.expiryDate  = data.expiryDate;
        if (data.stockedDate) b.stockedDate = data.stockedDate;
        if (data.purchasePrice) b.purchasePrice = Number(data.purchasePrice);
        if (data.salesPrice)    b.salesPrice    = Number(data.salesPrice);
        if (data.mrp)           b.mrp           = Number(data.mrp);
        if (data.gstPercent)    b.gstPercent    = Number(data.gstPercent);
        if (data.quantity)      b.quantity      = Number(data.quantity);
        
        // Remove flat fields from data so they don't cause issues if they were in schema
        delete data.batchNumber;
        delete data.expiryDate;
        delete data.stockedDate;
        delete data.purchasePrice;
        delete data.salesPrice;
        delete data.mrp;
        delete data.gstPercent;
        delete data.quantity;
        
        // Update top level product info
        Object.assign(stock, data);
        await stock.save();
        return res.json(stock);
      }
    }

    const stock = await Stock.findByIdAndUpdate(req.params.id, data, { new: true });
    if (!stock) return res.status(404).json({ message: "Not found" });
    res.json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};


export const markStockInactive = async (req, res) => {
  try {
    const stock = await Stock.findByIdAndUpdate(
      req.params.id, { status: "Inactive" }, { new: true }
    );
    if (!stock) return res.status(404).json({ message: "Stock not found" });
    res.json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const markStockActive = async (req, res) => {
  try {
    const stock = await Stock.findByIdAndUpdate(
      req.params.id, { status: "Active" }, { new: true }
    );
    if (!stock) return res.status(404).json({ message: "Stock not found" });
    res.json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// Master Data Methods
export const listCategories = async (req, res) => { try { res.json(await Category.find()); } catch(e) { res.status(500).json({message: e.message}); } };
export const addCategory = async (req, res) => { try { res.json(await Category.create({name: req.body.name})); } catch(e) { res.status(400).json({message: "Failed to add category"}); } };
export const deleteCategory = async (req, res) => { try { await Category.findByIdAndDelete(req.params.id); res.json({success: true}); } catch(e) { res.status(400).json({message: e.message}); } };

export const listGenericNames = async (req, res) => { try { res.json(await GenericName.find()); } catch(e) { res.status(500).json({message: e.message}); } };
export const addGenericName = async (req, res) => { try { res.json(await GenericName.create({name: req.body.name})); } catch(e) { res.status(400).json({message: "Failed to add generic name"}); } };
export const deleteGenericName = async (req, res) => { try { await GenericName.findByIdAndDelete(req.params.id); res.json({success: true}); } catch(e) { res.status(400).json({message: e.message}); } };

export const listHsnCodes = async (req, res) => { try { res.json(await HsnCode.find()); } catch(e) { res.status(500).json({message: e.message}); } };
export const addHsnCode = async (req, res) => { try { res.json(await HsnCode.create({code: req.body.code})); } catch(e) { res.status(400).json({message: "Failed to add HSN code"}); } };
export const deleteHsnCode = async (req, res) => { try { await HsnCode.findByIdAndDelete(req.params.id); res.json({success: true}); } catch(e) { res.status(400).json({message: e.message}); } };

export const listGst = async (req, res) => { try { res.json(await Gst.find()); } catch(e) { res.status(500).json({message: e.message}); } };
export const addGst = async (req, res) => { try { res.json(await Gst.create({percent: req.body.percent})); } catch(e) { res.status(400).json({message: "Failed to add GST"}); } };
export const deleteGst = async (req, res) => { try { await Gst.findByIdAndDelete(req.params.id); res.json({success: true}); } catch(e) { res.status(400).json({message: e.message}); } };

export const listStrengths = async (req, res) => { res.json([]); };
export const addStrength = async (req, res) => { res.json({}); };
export const deleteStrength = async (req, res) => { res.json({success: true}); };

export const listUnits = async (req, res) => { try { res.json(await Unit.find()); } catch(e) { res.status(500).json({message: e.message}); } };
export const addUnit = async (req, res) => { try { res.json(await Unit.create({name: req.body.name})); } catch(e) { res.status(400).json({message: "Failed to add unit"}); } };
export const deleteUnit = async (req, res) => { try { await Unit.findByIdAndDelete(req.params.id); res.json({success: true}); } catch(e) { res.status(400).json({message: e.message}); } };
