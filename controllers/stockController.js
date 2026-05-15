import Stock, {
  StockCategory,
  StockStrength,
  StockUnit,
  StockGst,
  StockGenericName,
  StockHsnCode,
} from "../models/Stock.js";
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

// ─────────────────────────────────────────────
// MASTER DATA: CATEGORIES
// ─────────────────────────────────────────────

export const listCategories = async (_, res) => {
  try {
    res.json(await StockCategory.find().sort({ name: 1 }));
  } catch (e) {
    res.status(500).json({ message: "Failed to list categories" });
  }
};

export const addCategory = async (req, res) => {
  try {
    res.status(201).json(await StockCategory.create({ name: req.body.name }));
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "Category already exists" });
    res.status(400).json({ message: e.message });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    res.json(await StockCategory.findByIdAndDelete(req.params.id));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ─────────────────────────────────────────────
// MASTER DATA: STRENGTHS
// ─────────────────────────────────────────────

export const listStrengths = async (_, res) => {
  try {
    res.json(await StockStrength.find());
  } catch (e) {
    res.status(500).json({ message: "Failed to list strengths" });
  }
};

export const addStrength = async (req, res) => {
  try {
    res.status(201).json(await StockStrength.create({ value: req.body.value }));
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "Strength already exists" });
    res.status(400).json({ message: e.message });
  }
};

export const deleteStrength = async (req, res) => {
  try {
    res.json(await StockStrength.findByIdAndDelete(req.params.id));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ─────────────────────────────────────────────
// MASTER DATA: UNITS
// ─────────────────────────────────────────────

export const listUnits = async (_, res) => {
  try {
    res.json(await StockUnit.find().sort({ name: 1 }));
  } catch (e) {
    res.status(500).json({ message: "Failed to list units" });
  }
};

export const addUnit = async (req, res) => {
  try {
    res.status(201).json(await StockUnit.create({ name: req.body.name }));
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "Unit already exists" });
    res.status(400).json({ message: e.message });
  }
};

export const deleteUnit = async (req, res) => {
  try {
    res.json(await StockUnit.findByIdAndDelete(req.params.id));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ─────────────────────────────────────────────
// MASTER DATA: GST
// ─────────────────────────────────────────────

export const listGst = async (_, res) => {
  try {
    res.json(await StockGst.find().sort({ percent: 1 }));
  } catch (e) {
    res.status(500).json({ message: "Failed to list GST" });
  }
};

export const addGst = async (req, res) => {
  try {
    res.status(201).json(await StockGst.create({ percent: req.body.percent }));
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "GST percentage already exists" });
    res.status(400).json({ message: e.message });
  }
};

export const deleteGst = async (req, res) => {
  try {
    res.json(await StockGst.findByIdAndDelete(req.params.id));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ─────────────────────────────────────────────
// MASTER DATA: GENERIC NAMES
// ─────────────────────────────────────────────

export const listGenericNames = async (_, res) => {
  try {
    res.json(await StockGenericName.find().sort({ name: 1 }));
  } catch (e) {
    res.status(500).json({ message: "Failed to list generic names" });
  }
};

export const addGenericName = async (req, res) => {
  try {
    res.status(201).json(await StockGenericName.create({ name: req.body.name }));
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "Generic name already exists" });
    res.status(400).json({ message: e.message });
  }
};

export const deleteGenericName = async (req, res) => {
  try {
    res.json(await StockGenericName.findByIdAndDelete(req.params.id));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// ─────────────────────────────────────────────
// MASTER DATA: HSN CODES
// ─────────────────────────────────────────────

export const listHsnCodes = async (_, res) => {
  try {
    res.json(await StockHsnCode.find().sort({ code: 1 }));
  } catch (e) {
    res.status(500).json({ message: "Failed to list HSN codes" });
  }
};

export const addHsnCode = async (req, res) => {
  try {
    res.status(201).json(await StockHsnCode.create({ code: req.body.code }));
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "HSN code already exists" });
    res.status(400).json({ message: e.message });
  }
};

export const deleteHsnCode = async (req, res) => {
  try {
    res.json(await StockHsnCode.findByIdAndDelete(req.params.id));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};
