import Role from "../models/Role.js";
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
  res.json(await Role.find().sort({ createdAt: 1 }));
};

export const create = async (req, res) => {
  try {
    const seq = await getNextSequence("role");
    const roleId = `R${seq.toString().padStart(3, "0")}`;
    const r = await Role.create({ roleId, name: req.body.name });
    res.json(r);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "Role already exists." });
    }
    res.status(500).json({ message: "Server error." });
  }
};

export const toggle = async (req, res) => {
  const r = await Role.findById(req.params.id);
  if (!r) return res.status(404).json({ message: "Role not found" });
  r.status = r.status === "Active" ? "InActive" : "Active";
  await r.save();
  res.json(r);
};

export const update = async (req, res) => {
  try {
    const { name, permissions } = req.body;
    const r = await Role.findById(req.params.id);
    if (!r) return res.status(404).json({ message: "Role not found" });

    if (name) r.name = name;
    if (permissions) r.permissions = permissions;
    
    await r.save();
    res.json(r);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "Role name already exists." });
    }
    res.status(500).json({ message: "Server error." });
  }
};
