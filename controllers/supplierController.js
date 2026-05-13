import Supplier from "../models/Supplier.js";
import Counter from "../models/Counter.js";

/* 🔹 UTIL */
const pad4 = (n) => n.toString().padStart(4, "0");

/* 🔹 INIT COUNTER */
async function getOrInitSupplierSeq() {
  let c = await Counter.findOne({ key: "supplier" });

  if (!c) {
    const count = await Supplier.countDocuments();
    c = await Counter.findOneAndUpdate(
      { key: "supplier" },
      { $set: { seq: count } },
      { upsert: true, new: true }
    );
  }

  return c.seq;
}

/* ✅ NEXT SUPPLIER CODE */
export const getNextSupplierCode = async (_req, res) => {
  try {
    const currentSeq = await getOrInitSupplierSeq();
    const nextSeq = currentSeq + 1;
    res.json({ nextCode: `SUP-${pad4(nextSeq)}` });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/* ✅ CREATE SUPPLIER */
export const createSupplier = async (req, res) => {
  try {
    await getOrInitSupplierSeq();

    const c = await Counter.findOneAndUpdate(
      { key: "supplier" },
      { $inc: { seq: 1 } },
      { new: true }
    );

    const supplierCode = `SUP-${pad4(c.seq)}`;

    const supplier = await Supplier.create({
      supplierCode,
      ...req.body,
    });

    res.status(201).json(supplier);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

/* ✅ LIST SUPPLIERS */
export const listSuppliers = async (_req, res) => {
  const suppliers = await Supplier.find().sort({ createdAt: -1 });
  res.json(suppliers);
};

/* ✅ GET SUPPLIER BY ID */
export const getSupplierById = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier)
      return res.status(404).json({ message: "Supplier not found" });

    res.json(supplier);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

/* ✅ UPDATE SUPPLIER */
export const updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!supplier)
      return res.status(404).json({ message: "Supplier not found" });

    res.json(supplier);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};
