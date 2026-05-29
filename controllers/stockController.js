import Stock, { Category, GenericName, HsnCode, Gst } from "../models/Stock.js";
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


export const listStocks = async (_req, res) => {
  try {
    const stocks = await Stock.find().sort({ createdAt: -1 });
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
    const stock = await Stock.findById(req.params.id);
    if (!stock) return res.status(404).json({ message: "Not found" });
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
export const listUnits = async (req, res) => { res.json([]); };
export const addUnit = async (req, res) => { res.json({}); };
export const deleteUnit = async (req, res) => { res.json({success: true}); };
