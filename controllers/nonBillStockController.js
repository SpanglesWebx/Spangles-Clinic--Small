import NonBillStock from "../models/NonBillStock.js";
import Counter from "../models/Counter.js";

const pad4 = (n) => n.toString().padStart(4, "0");

async function getOrInitSeq() {
  let c = await Counter.findOne({ key: "non-bill-product" });
  if (!c) {
    const count = await NonBillStock.countDocuments();
    c = await Counter.findOneAndUpdate(
      { key: "non-bill-product" },
      { $set: { seq: count } },
      { upsert: true, new: true }
    );
  }
  return c.seq;
}

// CREATE
export const createNonBillStock = async (req, res) => {
  try {
    await getOrInitSeq();
    const c = await Counter.findOneAndUpdate(
      { key: "non-bill-product" },
      { $inc: { seq: 1 } },
      { new: true }
    );

    const productCode = `N-PRD${pad4(c.seq)}`;

    const stock = await NonBillStock.create({
      productCode,
      ...req.body,
    });

    res.status(201).json(stock);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

// NEXT CODE (for frontend preview)
export const getNextNonBillCode = async (_req, res) => {
  const current = await getOrInitSeq();
  res.json({ nextCode: `N-PRD${pad4(current + 1)}` });
};

// GET ALL NON-BILL STOCKS
export const getNonBillStocks = async (_req, res) => {
  try {
    const stocks = await NonBillStock
      .find()
      .sort({ createdAt: -1 }); // newest first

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

