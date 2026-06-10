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
    let purchaseOrderNo = req.body.purchaseOrderNo;
    if (!purchaseOrderNo) {
      await getOrInitPurchaseSeq();
      const c = await Counter.findOneAndUpdate(
        { key: "purchase" },
        { $inc: { seq: 1 } },
        { new: true }
      );
      purchaseOrderNo = `PO-${pad4(c.seq)}`;
    }

    // 🔹 1. CALCULATE TOTALS
    const items = req.body.items || [];
    const billAmount = items.reduce((acc, item) => acc + (Number(item.totalAmount) || 0), 0);
    const totalItems = items.length;

    /* 🔹 2. CREATE PURCHASE RECORD */
    const purchase = await Purchase.create({
      purchaseOrderNo,
      ...req.body,
      billAmount,
      totalItems,
    });

    /* 🔹 3. UPDATE STOCK QUANTITY (Only if not explicitly skipped) */
    if (!req.body.skipStockUpdate) {
      for (const item of items) {
        if (!item.productCode) continue;

      let stock = await Stock.findOne({ productCode: item.productCode });

      const newBatch = {
        batchNumber:   item.batchNumber,
        expiryDate:    item.expiryDate,
        purchasePrice: item.purchasePrice, // Cost per strip
        salesPrice:    item.salePrice,     // Sale price per strip (from frontend stripPrice)
        tabletRate:    item.tabletRate,    // Sale price per tablet/unit
        mrp:           item.mrp,
        gstPercent:    item.gstPercent,
        discount:      item.discount || 0,
        free:          item.free || 0,
        quantity:      item.totalQty,
        stockedDate:   new Date(),
      };

      if (!stock) {
        // 🆕 Create new master stock entry if it doesn't exist
        await Stock.create({
          productCode:   item.productCode,
          productName:   item.productName,
          genericName:   item.genericName || "",
          hsnCode:       item.hsn,
          category:      item.category,
          unit:          item.unit || "",
          unitsPerStrip: item.unitsPerStrip || 1,
          status:        "Active",
          batches:       [newBatch],
        });
      } else {
        // 🔁 Update existing master stock
        const batchIndex = stock.batches.findIndex(
          (b) => b.batchNumber === item.batchNumber
        );

        if (batchIndex >= 0) {
          // Found matching batch → Update and add quantity
          stock.batches[batchIndex].quantity      = (stock.batches[batchIndex].quantity || 0) + item.totalQty;
          stock.batches[batchIndex].expiryDate    = item.expiryDate;
          stock.batches[batchIndex].purchasePrice = item.purchasePrice;
          stock.batches[batchIndex].salesPrice    = item.salePrice;
          stock.batches[batchIndex].mrp           = item.mrp;
          stock.batches[batchIndex].gstPercent    = item.gstPercent;
          stock.batches[batchIndex].discount      = item.discount || 0;
          stock.batches[batchIndex].free          = (stock.batches[batchIndex].free || 0) + (item.free || 0);
        } else {
          // New batch for existing product
          stock.batches.push(newBatch);
        }

        // Also update master fields if they were missing or changed
        if (item.hsn) stock.hsnCode = item.hsn;
        if (item.category) stock.category = item.category;
        if (item.unitsPerStrip !== undefined && item.unitsPerStrip !== null) {
          stock.unitsPerStrip = item.unitsPerStrip;
        }

        await stock.save();
      }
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

/* ✅ UPDATE PURCHASE */
export const updatePurchase = async (req, res) => {
  try {
    const purchase = await Purchase.findByIdAndUpdate(
      req.params.id,
      { ...req.body },
      { new: true }
    );

    if (!purchase)
      return res.status(404).json({ message: "Purchase not found" });

    // 🔹 Sync salePrice → salesPrice into stock batches on edit
    const items = req.body.items || [];
    for (const item of items) {
      if (!item.productCode) continue;

      const stock = await Stock.findOne({ productCode: item.productCode });
      if (!stock) continue;

      const batchIndex = stock.batches.findIndex(
        (b) => b.batchNumber === item.batchNumber
      );

      if (batchIndex >= 0) {
        if (item.purchasePrice !== undefined) stock.batches[batchIndex].purchasePrice = item.purchasePrice;
        if (item.salePrice     !== undefined) stock.batches[batchIndex].salesPrice    = item.salePrice;
        if (item.tabletRate    !== undefined) stock.batches[batchIndex].tabletRate    = item.tabletRate;
        if (item.mrp           !== undefined) stock.batches[batchIndex].mrp           = item.mrp;
        if (item.gstPercent    !== undefined) stock.batches[batchIndex].gstPercent    = item.gstPercent;
        if (item.discount      !== undefined) stock.batches[batchIndex].discount      = item.discount;
        await stock.save();
      }
    }

    res.json(purchase);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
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
    const updateFields = {
      paymentStatus: req.body.paymentStatus,
      paidAmount: req.body.paidAmount,
    };
    if (req.body.paymentMode !== undefined) updateFields.paymentMode = req.body.paymentMode;
    if (req.body.bankAccountId !== undefined) updateFields.bankAccountId = req.body.bankAccountId || null;

    const purchase = await Purchase.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true }
    );

    if (!purchase)
      return res.status(404).json({ message: "Purchase not found" });

    res.json(purchase);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

/* ✅ UPDATE STATUS BY PO NUMBER */
export const updatePurchaseStatusByPONumber = async (req, res) => {
  try {
    const purchase = await Purchase.findOneAndUpdate(
      { purchaseOrderNo: req.params.poNumber },
      { status: req.body.status },
      { new: true }
    );

    if (!purchase)
      return res.status(404).json({ message: "Purchase not found" });

    res.json(purchase);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};
