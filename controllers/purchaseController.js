import Purchase from "../models/Purchase.js";
import Counter from "../models/Counter.js";
import Stock from "../models/Stock.js";

/* 🔹 UTIL */
const pad4 = (n) => n.toString().padStart(4, "0");

/* 🔹 INIT PURCHASE COUNTER */
async function getOrInitPurchaseSeq() {
  let c = await Counter.findOne({ key: "purchase" });

  if (!c) {
    const count = await Purchase.countDocuments();
    c = await Counter.findOneAndUpdate(
      { key: "purchase" },
      { $set: { seq: count } },
      { upsert: true, new: true }
    );
  }

  return c.seq;
}

/* ✅ NEXT PURCHASE ORDER NO */
export const getNextPurchaseOrderNo = async (_req, res) => {
  try {
    const currentSeq = await getOrInitPurchaseSeq();
    const nextSeq = currentSeq + 1;
    res.json({ nextCode: `PO-${pad4(nextSeq)}` });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/* ✅ CREATE PURCHASE */
export const createPurchase = async (req, res) => {
  try {
    await getOrInitPurchaseSeq();

    const c = await Counter.findOneAndUpdate(
      { key: "purchase" },
      { $inc: { seq: 1 } },
      { new: true }
    );

    const purchaseOrderNo = `PO-${pad4(c.seq)}`;

    /* 🔹 CREATE PURCHASE */
    const purchase = await Purchase.create({
      purchaseOrderNo,
      ...req.body,
    });

    /* 🔹 UPDATE STOCK QUANTITY */
for (const item of req.body.items || []) {
  if (!item.productCode) continue;

  const stock = await Stock.findOne({
    productCode: item.productCode,
  });

  const newBatch = {
    batchNumber: item.batchNumber,
    expiryDate: item.expiryDate,
    purchasePrice: item.purchasePrice,
    salesPrice: item.mrp,
    mrp: item.mrp,
    gstPercent: item.gstPercent,
      discount: item.discount || 0,  // ✅ SAVE
  free: item.free || 0,          // ✅ SAVE
    quantity: item.totalQty,
    stockedDate: new Date(),
  };

  if (!stock) {
    // 🆕 New product
    await Stock.create({
      productCode: item.productCode,
      productName: item.productName,
      hsnCode: item.hsn,
      category: item.category,
      unit: item.unit,
      batches: [newBatch],
    });
  } else {
    // 🔁 Existing product
    const batchIndex = stock.batches.findIndex(
      (b) => b.batchNumber === item.batchNumber
    );

    if (batchIndex >= 0) {
      // SAME BATCH → increase qty
      stock.batches[batchIndex].quantity += item.totalQty;
stock.batches[batchIndex].discount = item.discount || 0;
stock.batches[batchIndex].free = item.free || 0;

    } else {
      // NEW BATCH
      stock.batches.push(newBatch);
    }

    await stock.save();
  }
}


    res.status(201).json(purchase);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

/* ✅ LIST PURCHASES */
export const listPurchases = async (_req, res) => {
  const purchases = await Purchase.find()
    .populate("supplier")
    .sort({ createdAt: -1 });

  res.json(purchases);
};

/* ✅ GET PURCHASE BY ID */
export const getPurchaseById = async (req, res) => {
  try {
    const purchase = await Purchase.findById(req.params.id)
      .populate("supplier");

    if (!purchase)
      return res.status(404).json({ message: "Purchase not found" });

    res.json(purchase);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

/* ✅ UPDATE PAYMENT */
export const updatePurchasePayment = async (req, res) => {
  try {
    const purchase = await Purchase.findByIdAndUpdate(
      req.params.id,
      {
        paymentStatus: req.body.paymentStatus,
        paidAmount: req.body.paidAmount,
      },
      { new: true }
    );

    if (!purchase)
      return res.status(404).json({ message: "Purchase not found" });

    res.json(purchase);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};
