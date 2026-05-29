import Unit from "../models/Unit.js";
import Counter from "../models/Counter.js";

const getNextSequence = async (name) => {
  const counter = await Counter.findOneAndUpdate(
    { key: name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
};

export const list = async (req, res) => {
  const units = await Unit.find().sort({ createdAt: 1 });
  
  // Auto-backfill missing unitIds
  for (let u of units) {
    if (!u.unitId) {
      const seq = await getNextSequence("unit");
      const newId = `U${seq.toString().padStart(3, "0")}`;
      u.unitId = newId;
      await Unit.updateOne({ _id: u._id }, { unitId: newId });
    }
  }
  
  res.json(units);
};

export const create = async (req, res) => {
  try {
    const seq = await getNextSequence("unit");
    const unitId = `U${seq.toString().padStart(3, "0")}`;
    const u = await Unit.create({ unitId, name: req.body.name });
    res.json(u);
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: "Unit already exists" });
    res.status(500).json({ message: "Server error" });
  }
};

export const toggle = async (req, res) => {
  const u = await Unit.findById(req.params.id);
  if (!u) return res.status(404).json({ message: "Unit not found" });
  u.status = u.status === "Active" ? "InActive" : "Active";
  await u.save();
  res.json(u);
};
