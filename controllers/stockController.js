import Stock from "../models/Stock.js";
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


export const createStock = async (req, res) => {
  try {
    await getOrInitProductSeq();
    const c = await Counter.findOneAndUpdate(
      { key: "product" },
      { $inc: { seq: 1 } },
      { new: true }
    );
    const productCode = `PRD${pad4(c.seq)}`;
    const stock = await Stock.create({
      productCode,
      productName: req.body.productName,
      genericName: req.body.genericName,
      hsnCode: req.body.hsnCode,
      category: req.body.category,
      strengthMg: req.body.strengthMg,
      unit: req.body.unit,
      lowStock: req.body.lowStock,
      gstPercent: req.body.gstPercent,
      expiryAlertValue: req.body.expiryAlertValue,
      expiryAlertUnit: req.body.expiryAlertUnit,

      // BATCH FIELDS (FLAT)
      batchNumber: req.body.batchNumber,
      expiryDate: req.body.expiryDate,
      stockedDate: req.body.stockedDate,
      purchasePrice: req.body.purchasePrice,
      salesPrice: req.body.salesPrice,
      mrp: req.body.mrp,
      quantity: req.body.quantity,
    });

    res.status(201).json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};


export const listStocks = async (_req, res) => {
  const stocks = await Stock.find().sort({ createdAt: -1 });
  res.json(stocks);
};


export const listCategories = async (_req, res) => {
  try {
    const categories = await Stock.distinct("category");
    res.json(categories.filter(Boolean));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};


export const getNextProductCode = async (_req, res) => {
  try {
    const currentSeq = await getOrInitProductSeq();
    const nextSeq = currentSeq + 1;
    const code = `PRD${pad4(nextSeq)}`;
    res.json({ nextCode: code });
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
    const stock = await Stock.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!stock) return res.status(404).json({ message: "Not found" });
    res.json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const markStockInactive = async (req, res) => {
  try {
    const stock = await Stock.findByIdAndUpdate(
      req.params.id,
      { status: "Inactive" },
      { new: true }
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
      req.params.id,
      { status: "Active" },
      { new: true }
    );
    if (!stock) return res.status(404).json({ message: "Stock not found" });
    res.json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};
